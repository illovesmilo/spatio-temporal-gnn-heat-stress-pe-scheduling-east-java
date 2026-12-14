import numpy as np
import pandas as pd

from .fetch_openmeteo import MissingDataError
from .regions import static_scaled
from .wbgt import compute_wbgt_c

WEATHER = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "shortwave_radiation", "wbgt_c"]


def build_window(frame, origin, regions, config):
    region_order = config["region_order"]
    times = pd.date_range(origin - pd.Timedelta(hours=71), origin, freq="h", tz="Asia/Jakarta")
    regions = regions.set_index("region_id").loc[region_order].reset_index()

    weather = {}
    for column in WEATHER[:-1]:
        pivoted = frame.pivot(index="time", columns="region_id", values=column).reindex(index=times, columns=region_order)
        pivoted = pivoted.ffill(limit=2)
        if pivoted.isna().any().any():
            raise MissingDataError(f"Gap >2h in {column} within 72h window ending {origin}")
        weather[column] = pivoted.to_numpy(dtype=float)

    wbgt = np.empty((72, 38), dtype=float)
    mid_hour_utc = (times - pd.Timedelta(minutes=30)).tz_convert("UTC")
    for j, row in enumerate(regions.itertuples()):
        wbgt[:, j] = compute_wbgt_c(
            mid_hour_utc,
            row.fetch_lat,
            row.fetch_lon,
            row.wbgt_elevation,
            weather["temperature_2m"][:, j],
            weather["relative_humidity_2m"][:, j],
            weather["wind_speed_10m"][:, j],
            weather["shortwave_radiation"][:, j],
        )

    if np.isnan(wbgt).any():
        raise MissingDataError("WBGT did not converge for some region-hours")

    weather["wbgt_c"] = wbgt
    features = np.empty((72, 38, 13), dtype=np.float32)

    statics = static_scaled(regions)
    features[:, :, 0] = statics[:, 0]
    features[:, :, 1] = statics[:, 1]
    features[:, :, 2] = statics[:, 2]
    features[:, :, 3] = regions["is_city"].to_numpy(dtype=np.float32)

    for k, column in enumerate(WEATHER):
        key = "wbgt_estimation_c" if column == "wbgt_c" else column
        features[:, :, 4 + k] = (weather[column] - config["feature_mean"][key]) / config["feature_std"][key]

    hour = times.hour.to_numpy(dtype=float)
    day = times.day_of_year.to_numpy(dtype=float) - 1
    days_in_year = np.where(times.is_leap_year, 366, 365)
    features[:, :, 9] = np.sin(2 * np.pi * hour / 24)[:, None]
    features[:, :, 10] = np.cos(2 * np.pi * hour / 24)[:, None]
    features[:, :, 11] = np.sin(2 * np.pi * day / days_in_year)[:, None]
    features[:, :, 12] = np.cos(2 * np.pi * day / days_in_year)[:, None]

    return features
