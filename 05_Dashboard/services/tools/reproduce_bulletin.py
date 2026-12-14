import sys
from pathlib import Path

import numpy as np
import pandas as pd
import torch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline.calibration import apply_qmaps, load_qmaps, to_safety_first
from pipeline.decision import SCHOOL_HOURS, daily_plan
from pipeline.graph import build_alpha0_graph
from pipeline.model import load_selected, predict_window
from pipeline.regions import REPO, canonical_regions, load_config, static_scaled

WINDOWS = REPO / "04_Outputs" / "preprocessing" / "model_windows.npz"
CHECKPOINT = REPO / "04_Outputs" / "modeling_stride13" / "checkpoints" / "STGNN_a0.0_L2_H64_lr0.001_seed42.pt"
QMAPS = Path(__file__).resolve().parents[1] / "data" / "qm_maps.npz"
ORIGIN = "2024-02-15 23:00"
REGION_ID = "3578"


def main():
    config = load_config()
    regions = canonical_regions()
    region_index = config["region_order"].index(REGION_ID)

    with np.load(WINDOWS, allow_pickle=True) as windows:
        times = pd.DatetimeIndex(windows["time_index"]).tz_localize("Asia/Jakarta")
        features = windows["features"].astype(np.float32)

    origin_idx = times.get_loc(pd.Timestamp(ORIGIN, tz="Asia/Jakarta"))
    window = features[origin_idx - 71:origin_idx + 1].copy()

    # Saved statics are config-scaled fetch values; training overwrote them with KG-scaled values (modeling cell 6).
    scaled = static_scaled(regions)
    window[:, :, 0] = scaled[:, 0]
    window[:, :, 1] = scaled[:, 1]
    window[:, :, 2] = scaled[:, 2]
    window[:, :, 3] = regions["is_city"].to_numpy(dtype=np.float32)

    graph = build_alpha0_graph()
    print("graph undirected edges:", graph["undirected_edges"], "lambda_max:", round(graph["lambda_max"], 6))

    state = torch.load(CHECKPOINT, map_location="cpu", weights_only=False)
    buffers = state["best_model"]
    print("edge_index match:", np.array_equal(buffers["edge_index"].numpy(), graph["edge_index"]))
    print("L_scaled max diff:", float(np.abs(buffers["L_scaled"].numpy() - graph["L_scaled"]).max()))

    model, target_mean, target_std = load_selected(CHECKPOINT, graph, config["target_mean"], config["target_std"])
    raw_celsius = predict_window(model, window, target_mean, target_std)

    clock_hours = [(23 + 1 + lead) % 24 for lead in range(24)]
    balanced = apply_qmaps(raw_celsius, clock_hours, load_qmaps(QMAPS))
    safety = to_safety_first(balanced)

    school_leads = [clock_hours.index(hour) for hour in SCHOOL_HOURS]
    rows = daily_plan("2024-02-16", regions["region_id"].tolist(), regions["region_name"].tolist(),
                      safety[:, school_leads], "2024-02-15T23:00:00+07:00", "era5")
    surabaya = rows[region_index]
    balanced_max = round(float(balanced[region_index][school_leads].max()), 2)
    print("Surabaya reproduced:", surabaya)
    print("Balanced school max:", balanced_max, "(expected 35.20)")

    ok = (
        surabaya["forecast_worst_category"] == "Black"
        and surabaya["outdoor_until_hour"] == 8
        and surabaya["red_black_hours"] == [8, 9, 10, 11, 12, 13, 14]
        and abs(balanced_max - 35.20) <= 0.05
    )
    print("REPRODUCE:", "PASS" if ok else "FAIL")
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
