import time
from concurrent.futures import ThreadPoolExecutor

import pandas as pd
import requests

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
HOURLY = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "shortwave_radiation"]


class MissingDataError(RuntimeError):
    pass


def _get_json(url, params):
    for attempt in range(3):
        try:
            response = requests.get(url, params=params, timeout=120)
            if response.status_code == 429 or response.status_code >= 500:
                time.sleep(10 * (attempt + 1))
                continue
            response.raise_for_status()
            return response.json()
        except requests.RequestException:
            if attempt == 2:
                raise
            time.sleep(10 * (attempt + 1))


def _fetch_one(url, lat, lon, start, end):
    params = {
        "latitude": lat,
        "longitude": lon,
        "start_date": start.strftime("%Y-%m-%d"),
        "end_date": end.strftime("%Y-%m-%d"),
        "hourly": HOURLY,
        "timezone": "Asia/Jakarta",
        "wind_speed_unit": "ms",
    }
    if url == ARCHIVE_URL:
        params["models"] = "era5_seamless"

    frame = pd.DataFrame(_get_json(url, params)["hourly"])
    frame["time"] = pd.to_datetime(frame["time"]).dt.tz_localize("Asia/Jakarta")
    return frame.set_index("time").sort_index()


def fetch_window(origin, regions):
    # Returns long frame indexed for features.py; archive preferred, forecast fills gaps (ERA5 lag).
    start = origin - pd.Timedelta(hours=71)
    expected = pd.date_range(start, origin, freq="h", tz="Asia/Jakarta")

    def one_region(row):
        archive = _fetch_one(ARCHIVE_URL, row.fetch_lat, row.fetch_lon, start, origin)
        forecast = _fetch_one(FORECAST_URL, row.fetch_lat, row.fetch_lon, start, origin)

        merged = archive.combine_first(forecast).reindex(expected)
        source = "era5" if merged["temperature_2m"].notna().all() else "mixed"
        merged["region_id"] = row.region_id
        merged["input_source"] = source
        return merged.reset_index(names="time")

    with ThreadPoolExecutor(max_workers=8) as pool:
        frames = list(pool.map(one_region, [r for r in regions.itertuples()]))

    return pd.concat(frames, ignore_index=True)
