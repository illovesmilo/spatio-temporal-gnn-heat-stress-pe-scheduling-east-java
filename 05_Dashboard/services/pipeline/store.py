import json
import os
from pathlib import Path

import requests


def _load_local_env():
    # Minimal services/.env loader for local runs; CI uses real env vars/secrets.
    env_path = Path(__file__).resolve().parents[1] / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            name, value = line.split("=", 1)
            os.environ.setdefault(name.strip(), value.strip())


def supabase_config():
    _load_local_env()
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    return url, key


def _upsert(table, rows, conflict, url, key):
    for start in range(0, len(rows), 500):
        chunk = rows[start:start + 500]
        response = requests.post(
            f"{url}/rest/v1/{table}",
            params={"on_conflict": conflict},
            headers={
                "apikey": key,
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
                "Prefer": "resolution=merge-duplicates,return=minimal",
            },
            json=chunk,
            timeout=120,
        )
        response.raise_for_status()


def upsert_to_supabase(daily_rows, hourly_rows, run_row):
    url, key = supabase_config()
    if not url or not key:
        raise RuntimeError("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set")

    _upsert("daily_plans", daily_rows, "target_date,region_id,mode", url, key)
    _upsert("hourly_forecasts", hourly_rows, "target_date,region_id,hour,mode", url, key)
    _upsert("runs", [run_row], "run_id", url, key)


def write_snapshot(path, payload):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2))
