import numpy as np

FLAG_CUTS = np.array([27.8, 30.6, 33.4])
FLAG_LABELS = ["Green", "Yellow", "Red", "Black"]
SCHOOL_HOURS = list(range(7, 15))
SCHOOL_END = 15

PLAN_BANDS = [
    (15, None, "Full day outdoors"),
    (12, 14, "Outdoors until noon or later"),
    (10, 11, "Outdoors until late morning"),
    (8, 9, "Early morning only"),
    (0, 7, "Indoors or light all day"),
]


def flag_code(wbgt_c):
    return np.searchsorted(FLAG_CUTS, wbgt_c, side="right")


def plan_label(cutoff_hour):
    for low, high, label in PLAN_BANDS:
        if cutoff_hour >= low and (high is None or cutoff_hour <= high):
            return label
    raise ValueError(cutoff_hour)


def daily_plan(target_date, region_ids, region_names, safety_school, issued_at, input_source):
    # safety_school: (38, 8) degC over SCHOOL_HOURS slots. Safety-first is the decision variant.
    codes = flag_code(safety_school)
    rows = []

    for r in range(len(region_ids)):
        red_slots = [SCHOOL_HOURS[j] for j in range(8) if codes[r, j] >= 2]
        cutoff = red_slots[0] if red_slots else SCHOOL_END
        rows.append({
            "target_date": str(target_date),
            "region_id": str(region_ids[r]),
            "region_name": region_names[r],
            "mode": "live",
            "forecast_max_wbgt_safety_c": round(float(safety_school[r].max()), 2),
            "forecast_worst_category": FLAG_LABELS[int(codes[r].max())],
            "red_black_hours": red_slots,
            "red_black_count": len(red_slots),
            "outdoor_until_hour": int(cutoff),
            "plan_label": plan_label(int(cutoff)),
            "issued_at": issued_at,
            "input_source": input_source,
        })
    return rows


def hourly_rows(target_date, region_ids, clock_hours, balanced, safety, observed=None):
    safety_codes = flag_code(safety)
    rows = []

    for lead, hour in enumerate(clock_hours):
        for r, region_id in enumerate(region_ids):
            rows.append({
                "target_date": str(target_date),
                "region_id": str(region_id),
                "hour": int(hour),
                "mode": "live",
                "wbgt_balanced_c": round(float(balanced[r, lead]), 2),
                "wbgt_safety_c": round(float(safety[r, lead]), 2),
                "category_safety": FLAG_LABELS[int(safety_codes[r, lead])],
                "observed_c": None if observed is None else round(float(observed[r, lead]), 2),
            })
    return rows
