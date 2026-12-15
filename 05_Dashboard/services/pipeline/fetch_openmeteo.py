import pandas as pd
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
HOURLY = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m", "shortwave_radiation"]
TIMEOUT = (10, 90)


class MissingDataError(RuntimeError):
    pass


def _session():
    # Retries timeouts, connect errors, 429 and 5xx with exponential backoff (honours Retry-After).
    retry = Retry(total=5, connect=5, read=5, status=5, backoff_factor=5,
                  status_forcelist=[429, 500, 502, 503, 504], respect_retry_after_header=True)
    session = requests.Session()
    session.mount("https://", HTTPAdapter(max_retries=retry))
    return session


SESSION = _session()


def _fetch_all(url, regions, start, end):
    # One multi-location request per API instead of one per region; response list keeps input order.
    params = {
        "latitude": ",".join(str(lat) for lat in regions["fetch_lat"]),
        "longitude": ",".join(str(lon) for lon in regions["fetch_lon"]),
        "start_date": start.strftime("%Y-%m-%d"),
        "end_date": end.strftime("%Y-%m-%d"),
        "hourly": ",".join(HOURLY),
        "timezone": "Asia/Jakarta",
        "wind_speed_unit": "ms",
    }
    if url == ARCHIVE_URL:
        params["models"] = "era5_seamless"

    response = SESSION.get(url, params=params, timeout=TIMEOUT)
    response.raise_for_status()
    payload = response.json()
    payload = payload if isinstance(payload, list) else [payload]

    frames = []
    for item in payload:
        frame = pd.DataFrame(item["hourly"])
        frame["time"] = pd.to_datetime(frame["time"]).dt.tz_localize("Asia/Jakarta")
        frames.append(frame.set_index("time").sort_index())
    return frames


def fetch_window(origin, regions):
    # Returns long frame indexed for features.py; archive preferred, forecast fills gaps (ERA5 lag).
    start = origin - pd.Timedelta(hours=71)
    expected = pd.date_range(start, origin, freq="h", tz="Asia/Jakarta")

    archives = _fetch_all(ARCHIVE_URL, regions, start, origin)
    forecasts = _fetch_all(FORECAST_URL, regions, start, origin)
    if not len(archives) == len(forecasts) == len(regions):
        raise MissingDataError(f"expected {len(regions)} locations, got {len(archives)}/{len(forecasts)}")

    frames = []
    for region_id, archive, forecast in zip(regions["region_id"], archives, forecasts):
        merged = archive.combine_first(forecast).reindex(expected)
        merged["region_id"] = region_id
        merged["input_source"] = "era5" if merged["temperature_2m"].notna().all() else "mixed"
        frames.append(merged.reset_index(names="time"))

    return pd.concat(frames, ignore_index=True)
