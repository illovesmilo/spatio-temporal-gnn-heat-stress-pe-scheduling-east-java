import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline.calibration import MARGIN_C, fit_qmaps, save_qmaps
from pipeline.decision import SCHOOL_HOURS, flag_code
from pipeline.regions import REPO, load_config

WINDOWS = REPO / "04_Outputs" / "preprocessing" / "model_windows.npz"
VAL_PRED = REPO / "04_Outputs" / "testing_risk_mapping" / "predictions" / "STGNN_a0.0_L2_H64_lr0.001_seed42__validation.npy"
OUT = Path(__file__).resolve().parents[1] / "data" / "qm_maps.npz"


def forecast_origins(times, split):
    config = load_config()
    start_s, end_s = config["split_periods"][split]
    start = times.get_loc(pd.Timestamp(start_s, tz="Asia/Jakarta"))
    end = times.get_loc(pd.Timestamp(end_s, tz="Asia/Jakarta"))
    return np.arange(max(start - 1, 71), end - 23)


def main():
    with np.load(WINDOWS, allow_pickle=True) as windows:
        times = pd.DatetimeIndex(windows["time_index"]).tz_localize("Asia/Jakarta")
        targets_celsius = windows["targets_celsius"]

    origins = forecast_origins(times, "validation")
    target_index = origins[:, None] + np.arange(1, 25)
    truth = targets_celsius[target_index].transpose(0, 2, 1)
    target_hours = times.hour.to_numpy()[target_index]
    pred = np.load(VAL_PRED, mmap_mode="r")

    print("truth", truth.shape, "pred", pred.shape, "hours", target_hours.shape)
    assert truth.shape == pred.shape

    qmaps = fit_qmaps(np.asarray(pred), truth, target_hours)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    save_qmaps(OUT, qmaps)
    print("wrote", OUT)

    # Sanity: Safety-first Red/Black recall on first 500 validation windows, school slots.
    from pipeline.calibration import apply_qmaps

    clock_hours = [(23 + 1 + lead) % 24 for lead in range(24)]
    school_leads = [clock_hours.index(hour) for hour in SCHOOL_HOURS]
    hits = total = 0
    for i in range(500):
        balanced = apply_qmaps(np.asarray(pred[i]), clock_hours, qmaps)
        safety = flag_code(balanced[:, school_leads] + MARGIN_C)
        observed = flag_code(truth[i][:, school_leads])
        hits += int((observed >= 2).sum() and (safety[observed >= 2] >= 2).sum())
        total += int((observed >= 2).sum())
    print("validation safety-first red/black recall (500 windows):", round(hits / max(total, 1), 4), "margin:", MARGIN_C)


if __name__ == "__main__":
    main()
