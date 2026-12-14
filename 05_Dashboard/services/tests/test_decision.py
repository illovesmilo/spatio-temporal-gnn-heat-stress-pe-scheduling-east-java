import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline.decision import SCHOOL_HOURS, daily_plan, flag_code, plan_label


def main():
    assert flag_code(np.array([27.79, 27.8, 30.59, 30.6, 33.39, 33.4])).tolist() == [0, 1, 1, 2, 2, 3]
    assert plan_label(15) == "Full day outdoors"
    assert plan_label(12) == "Outdoors until noon or later"
    assert plan_label(10) == "Outdoors until late morning"
    assert plan_label(8) == "Early morning only"
    assert plan_label(7) == "Indoors or light all day"

    safety = np.array([
        [25, 26, 27, 28, 29, 29, 28, 27],
        [32, 33, 34, 34, 33, 32, 31, 30],
    ], dtype=float)
    rows = daily_plan("2026-12-15", ["3501", "3578"], ["Pacitan", "Kota Surabaya"], safety, "2026-12-14T23:00:00+07:00", "era5")

    assert rows[0]["outdoor_until_hour"] == 15 and rows[0]["red_black_hours"] == []
    assert rows[0]["forecast_worst_category"] == "Yellow"
    assert rows[1]["outdoor_until_hour"] == 7 and rows[1]["plan_label"] == "Indoors or light all day"
    assert rows[1]["red_black_hours"] == [7, 8, 9, 10, 11, 12, 13]
    assert len(SCHOOL_HOURS) == 8

    print("decision tests PASS")


if __name__ == "__main__":
    main()
