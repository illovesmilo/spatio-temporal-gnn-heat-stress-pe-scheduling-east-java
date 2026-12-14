# Jam Merah PJOK Dashboard

React frontend (`frontend/`) + Python nightly pipeline (`services/`).
Plan: `docs/dashboard-plan.md` (local only). Code rules: repo-root `AGENTS.md`.

## Frontend (local)

```bash
nvm use            # Node 22 from frontend/.nvmrc
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # production build to dist/
```

Archive data lives in `frontend/public/data/` (regenerate below). Deploy: Vercel project with
**Root Directory = `05_Dashboard/frontend`**.

Optional live env — copy `frontend/.env.example` to `frontend/.env` (gitignored; empty values = archive + snapshot mode):

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon key>   # read-only, protected by RLS
```

## Backend pipeline

```bash
cd services
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r requirements.lock.txt --extra-index-url https://download.pytorch.org/whl/cpu

.venv/bin/python tools/prepare_archive.py     # archive JSON from 04_Outputs (Phase 0)
.venv/bin/python tools/fit_qmaps.py           # quantile maps -> data/qm_maps.npz
.venv/bin/python tests/test_decision.py
.venv/bin/python tools/reproduce_bulletin.py  # acceptance: Surabaya 2024-02-16 vs bulletin row
.venv/bin/python run_nightly.py --dry-run     # one nightly forecast, no Supabase write
```

## Nightly (GitHub Actions)

`.github/workflows/nightly-forecast.yml` runs 23:10 WIB daily: fetch Open-Meteo (ERA5 archive,
Forecast-API gap fill) → WBGT Liljegren → ST-GNN checkpoint → quantile mapping + 1.05 °C
Safety-first → decision → Supabase upsert + snapshot commit to
`frontend/public/data/live/latest_plan.json`.

Required repo secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (service role stays server-side only).
Supabase schema: `supabase/schema.sql` (run once in the SQL editor).

## Layout

```
frontend/src/        App + tabs (Hari Ini, Peta Jatim, Mingguan, Hasil Uji, Metodologi)
frontend/public/data archive JSON + hourly chunks + live snapshot slot
services/pipeline/   fetch → wbgt → features → graph/model → calibration → decision → store
services/tools/      prepare_archive · fit_qmaps · reproduce_bulletin
supabase/schema.sql  tables + RLS
```
