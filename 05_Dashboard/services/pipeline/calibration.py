import numpy as np

MARGIN_C = 1.05
QUANTILES = np.linspace(0, 1, 101)


def fit_qmaps(pred_windows_c, truth_windows_c, target_hours):
    # pred/truth: (windows, 38, 24) in degC; target_hours: (windows, 24) hour-of-day. Testing notebook cell 38.
    pred = np.asarray(pred_windows_c).transpose(0, 2, 1)
    truth = np.asarray(truth_windows_c).transpose(0, 2, 1)
    hours = np.asarray(target_hours).ravel()
    pred_flat = pred.reshape(-1, 38)
    truth_flat = truth.reshape(-1, 38)

    q_pred = np.empty((24, 38, len(QUANTILES)), dtype=np.float32)
    q_true = np.empty((24, 38, len(QUANTILES)), dtype=np.float32)
    for hour in range(24):
        mask = hours == hour
        for region in range(38):
            q_pred[hour, region] = np.quantile(pred_flat[mask, region], QUANTILES)
            q_true[hour, region] = np.quantile(truth_flat[mask, region], QUANTILES)
    return {"q_pred": q_pred, "q_true": q_true}


def apply_qmaps(pred_region_lead_c, clock_hours, qmaps):
    # pred: (38, 24) degC; clock_hours: length-24 clock hours per lead.
    out = np.empty_like(np.asarray(pred_region_lead_c, dtype=np.float32))
    for lead, hour in enumerate(clock_hours):
        for region in range(38):
            xp = qmaps["q_pred"][hour, region]
            fp = qmaps["q_true"][hour, region]
            x = float(pred_region_lead_c[region, lead])
            value = np.interp(x, xp, fp)
            if x > xp[-1]:
                value = fp[-1] + (x - xp[-1])
            elif x < xp[0]:
                value = fp[0] + (x - xp[0])
            out[region, lead] = value
    return out


def save_qmaps(path, qmaps):
    np.savez_compressed(path, q_pred=qmaps["q_pred"], q_true=qmaps["q_true"])


def load_qmaps(path):
    with np.load(path) as data:
        return {"q_pred": data["q_pred"], "q_true": data["q_true"]}


def to_safety_first(balanced_c):
    return np.asarray(balanced_c, dtype=np.float32) + MARGIN_C
