import json
import shutil
import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline.decision import SCHOOL_HOURS, plan_label
from pipeline.regions import KG, REPO

SRC = REPO / "04_Outputs" / "testing_risk_mapping"
PUBLIC = REPO / "05_Dashboard" / "frontend" / "public" / "data"
MARGIN = 1.05


def parse_slots(text):
    text = str(text).strip()
    return [] if text in ("-", "", "nan") else [int(part.strip()) for part in text.split(",") if part.strip()]


def main():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    (PUBLIC / "hourly").mkdir(exist_ok=True)

    shutil.copy(KG / "jatim_adm2.geojson", PUBLIC / "jatim.geojson")

    hourly = pd.read_parquet(SRC / "kg_has_risk_level_forecast_test.parquet")
    print("kg hourly columns:", list(hourly.columns), "rows:", len(hourly))
    hourly["valid_time"] = pd.to_datetime(hourly["valid_time"])
    hourly["date"] = hourly["valid_time"].dt.date.astype(str)
    hourly["hour"] = hourly["valid_time"].dt.hour
    hourly["wbgt_safety_c"] = hourly["forecast_wbgt_c"] + MARGIN
    # Stored flag was derived from unrounded values; recomputing from rounded degC flips boundary hours.
    hourly["category_safety"] = hourly["dst_safety_first_flag"]
    hourly = hourly[(hourly["hour"] >= 5) & (hourly["hour"] <= 18)]

    hourly_out = hourly.rename(columns={
        "src_region_id": "region_id",
        "forecast_wbgt_c": "wbgt_balanced_c",
        "observed_wbgt_c": "observed_c",
    })[["date", "region_id", "hour", "wbgt_balanced_c", "wbgt_safety_c", "category_safety", "observed_c"]]
    hourly_out["region_id"] = hourly_out["region_id"].astype(str)
    for col in ["wbgt_balanced_c", "wbgt_safety_c", "observed_c"]:
        hourly_out[col] = hourly_out[col].astype(float).round(2)

    written = 0
    for date, group in hourly_out.groupby("date"):
        group.to_json(PUBLIC / "hourly" / f"{date}.json", orient="records")
        written += 1
    print("hourly date files:", written)

    daily = pd.read_csv(SRC / "pjok_daily_plan_test.csv", dtype={"region_id": str})
    daily_out = []

    # Recompute decision fields from hourly safety series; compare with the notebook CSV.
    school = hourly_out[hourly_out["hour"].isin(SCHOOL_HOURS)]
    recomputed = {}
    label_code = {"Green": 0, "Yellow": 1, "Red": 2, "Black": 3}
    for (date, region_id), group in school.groupby(["date", "region_id"]):
        group = group.sort_values("hour")
        codes = group["category_safety"].map(label_code).to_numpy()
        slots = [int(h) for h, c in zip(group["hour"], codes) if c >= 2]
        cutoff = slots[0] if slots else 15
        recomputed[(date, region_id)] = (cutoff, slots)

    mismatch_count = 0
    for row in daily.itertuples():
        key = (str(row.date), str(row.region_id))
        cutoff, slots = recomputed.get(key, (int(row.recommended_outdoor_until_hour), parse_slots(row.red_or_black_hours_forecast)))
        if cutoff != int(row.recommended_outdoor_until_hour) or slots != parse_slots(row.red_or_black_hours_forecast):
            mismatch_count += 1

        daily_out.append({
            "target_date": str(row.date),
            "weekday": row.weekday,
            "school_day": bool(row.school_day),
            "region_id": str(row.region_id),
            "region_name": row.region_name,
            "mode": "archive",
            "forecast_max_wbgt_safety_c": round(float(row.forecast_max_wbgt_c) + MARGIN, 2),
            "forecast_max_wbgt_balanced_c": float(row.forecast_max_wbgt_c),
            "observed_max_wbgt_c": float(row.observed_max_wbgt_c),
            "forecast_worst_category": row.forecast_worst_category,
            "observed_worst_category": row.observed_worst_category,
            "red_black_hours": slots,
            "red_black_count": len(slots),
            "outdoor_until_hour": cutoff,
            "observed_outdoor_until_hour": int(row.observed_outdoor_until_hour),
            "plan_label": plan_label(cutoff),
            "observed_plan": row.observed_plan,
            "issued_at": f"{pd.Timestamp(row.date) - pd.Timedelta(days=1):%Y-%m-%d}T23:00:00+07:00",
            "input_source": "era5",
        })

    print("daily rows:", len(daily_out), "recomputed mismatches:", mismatch_count)
    (PUBLIC / "daily.json").write_text(json.dumps(daily_out))

    def records(path):
        return pd.read_csv(path).to_dict(orient="records") if Path(path).exists() else []

    kpi = {
        "summary": json.loads((SRC / "testing_summary.json").read_text()),
        "leaderboard": records(SRC / "test_leaderboard.csv"),
        "ablation_main": records(SRC / "ablation_main_A_to_F.csv"),
        "ablation_secondary": records(SRC / "ablation_secondary.csv"),
        "policy_comparison": records(SRC / "pjok_policy_comparison.csv"),
        "precision_recall": records(SRC / "risk_category_precision_recall.csv"),
        "red_flag_by_region": records(SRC / "red_flag_hours_by_region.csv"),
        "mae_by_region": records(SRC / "test_mae_by_region.csv"),
    }
    (PUBLIC / "kpi.json").write_text(json.dumps(kpi))

    multiseed = {}
    for name, folder in [("ablation", "multiseed_ablation"), ("followup", "multiseed_followup"), ("oversmoothing", "multiseed_oversmoothing")]:
        folder_path = REPO / "04_Outputs" / folder
        multiseed[name] = {p.stem: records(p) for p in sorted(folder_path.glob("*.csv"))} if folder_path.exists() else {}

    methodology = {
        "graph_summary": json.loads((KG / "graph_summary.json").read_text()),
        "graph_characteristics": records(REPO / "04_Outputs" / "modeling_stride13" / "graph_characteristics.csv"),
        "selected_config": json.loads((REPO / "04_Outputs" / "modeling_stride13" / "selected_config.json").read_text()),
        "cutoff_by_region_month": records(SRC / "outdoor_cutoff_hour_by_region_and_month.csv"),
        "recommendations_by_region_month": records(SRC / "pjok_recommendations_by_region_and_month.csv"),
        "multiseed": multiseed,
    }
    (PUBLIC / "methodology.json").write_text(json.dumps(methodology))
    print("wrote", PUBLIC)


if __name__ == "__main__":
    main()
