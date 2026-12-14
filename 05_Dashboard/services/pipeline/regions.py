import json
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd

REPO = Path(__file__).resolve().parents[3]
KG = REPO / "03_Data" / "processed" / "knowledge_graph"
RAW = REPO / "03_Data" / "raw"
CONFIG_PATH = REPO / "03_Data" / "processed" / "sliding_windows" / "preprocessing_config.json"


@lru_cache(maxsize=1)
def load_config():
    return json.loads(CONFIG_PATH.read_text())


@lru_cache(maxsize=1)
def canonical_regions():
    # KG values feed model statics; elevasi file carries the original fetch coords + WBGT elevation.
    kg = pd.read_csv(KG / "regions.csv", dtype={"region_id": str})
    elev = pd.read_csv(RAW / "elevasi_jawa_timur.csv", encoding="utf-8-sig", dtype={"region_id": str})
    elev = elev.rename(columns={"latitude": "fetch_lat", "longitude": "fetch_lon", "elevation": "wbgt_elevation"})

    regions = kg.merge(elev[["region_id", "fetch_lat", "fetch_lon", "wbgt_elevation"]], on="region_id", how="left")
    regions = regions.set_index("region_id").loc[load_config()["region_order"]].reset_index()

    assert len(regions) == 38 and regions[["fetch_lat", "wbgt_elevation"]].notna().all().all()
    return regions


def static_scaled(regions):
    # Modeling cell 6: tile KG statics over train hours, scale by that frame's mean/std (ddof=1).
    values = regions[["lat", "lon", "elevation"]].to_numpy(float)
    return ((values - values.mean(axis=0)) / values.std(axis=0, ddof=1)).astype(np.float32)
