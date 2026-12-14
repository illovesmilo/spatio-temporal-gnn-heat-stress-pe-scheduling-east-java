import argparse
import sys
import traceback
import uuid
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent))

from pipeline.calibration import apply_qmaps, load_qmaps, to_safety_first
from pipeline.decision import SCHOOL_HOURS, daily_plan, hourly_rows
from pipeline.features import build_window
from pipeline.fetch_openmeteo import fetch_window
from pipeline.graph import build_alpha0_graph
from pipeline.model import load_selected, predict_window
from pipeline.regions import REPO, canonical_regions, load_config
from pipeline.store import supabase_config, upsert_to_supabase, write_snapshot

SERVICES = Path(__file__).resolve().parent
DEFAULT_CHECKPOINT = REPO / "04_Outputs" / "modeling_stride13" / "checkpoints" / "STGNN_a0.0_L2_H64_lr0.001_seed42.pt"
DEFAULT_QMAPS = SERVICES / "data" / "qm_maps.npz"
DEFAULT_SNAPSHOT = REPO / "05_Dashboard" / "frontend" / "public" / "data" / "live" / "latest_plan.json"


def run_nightly(origin, checkpoint=DEFAULT_CHECKPOINT, qmaps_path=DEFAULT_QMAPS, snapshot_path=DEFAULT_SNAPSHOT, dry_run=False):
    config = load_config()
    regions = canonical_regions()
    run_id = str(uuid.uuid4())
    issued_raw = (origin + pd.Timedelta(minutes=10)).strftime("%Y-%m-%dT%H:%M:%S%z")
    issued_at = issued_raw[:-2] + ":" + issued_raw[-2:]
    target_date = (origin + pd.Timedelta(days=1)).date()

    frame = fetch_window(origin, regions)
    input_source = "mixed" if set(frame["input_source"]) != {"era5"} else "era5"
    if set(frame["input_source"]) == {"forecast"}:
        input_source = "forecast"

    window = build_window(frame, origin, regions, config)

    graph = build_alpha0_graph()
    model, target_mean, target_std = load_selected(checkpoint, graph, config["target_mean"], config["target_std"])
    raw_celsius = predict_window(model, window, target_mean, target_std)

    clock_hours = [(origin.hour + 1 + lead) % 24 for lead in range(24)]
    balanced = apply_qmaps(raw_celsius, clock_hours, load_qmaps(qmaps_path))
    safety = to_safety_first(balanced)

    school_leads = [clock_hours.index(hour) for hour in SCHOOL_HOURS]
    safety_school = safety[:, school_leads]

    daily = daily_plan(target_date, regions["region_id"].tolist(), regions["region_name"].tolist(),
                       safety_school, issued_at, input_source)
    hourly = hourly_rows(target_date, regions["region_id"].tolist(), clock_hours, balanced, safety)

    run_row = {
        "run_id": run_id,
        "issued_at": issued_at,
        "origin_time": origin.strftime("%Y-%m-%dT%H:%M:%S") + "+07:00",
        "target_date": str(target_date),
        "input_source": input_source,
        "model_id": Path(checkpoint).stem,
        "margin_c": 1.05,
        "status": "success",
        "error": None,
    }

    write_snapshot(snapshot_path, {
        "issued_at": issued_at,
        "origin_time": run_row["origin_time"],
        "target_date": str(target_date),
        "input_source": input_source,
        "plans": daily,
    })

    if not dry_run:
        url, key = supabase_config()
        if url and key:
            upsert_to_supabase(daily, hourly, run_row)

    return run_row, daily


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--origin", help="ISO origin hour, e.g. 2026-12-14T23:00+07:00 (default: latest past 23:00 WIB)")
    parser.add_argument("--dry-run", action="store_true", help="skip Supabase upsert")
    args = parser.parse_args()

    if args.origin:
        origin = pd.Timestamp(args.origin).tz_convert("Asia/Jakarta")
    else:
        # Latest past 23:00 WIB, so a cron run delayed past midnight still forecasts the right day.
        now = pd.Timestamp.now(tz="Asia/Jakarta")
        origin = now.normalize() + pd.Timedelta(hours=23)
        if origin > now:
            origin -= pd.Timedelta(days=1)

    try:
        run_row, daily = run_nightly(origin, dry_run=args.dry_run)
        print(f"OK {run_row['run_id']} target={run_row['target_date']} source={run_row['input_source']}")
        for row in sorted(daily, key=lambda r: r["outdoor_until_hour"])[:5]:
            print(row["region_name"], row["forecast_worst_category"], "until", row["outdoor_until_hour"])
    except Exception as exc:
        traceback.print_exc()
        print(f"FAILED origin={origin}: {exc}", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    main()
