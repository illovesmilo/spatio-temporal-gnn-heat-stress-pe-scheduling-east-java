-- Jam Merah PJOK dashboard storage. Run once in Supabase SQL editor.
-- Service-role key (GitHub secrets only) bypasses RLS; anon key is read-only public.

create table if not exists public.daily_plans (
  target_date date not null,
  region_id text not null,
  region_name text not null,
  mode text not null default 'live',
  forecast_max_wbgt_safety_c numeric not null,
  forecast_worst_category text not null,
  red_black_hours int[] not null default '{}',
  red_black_count int not null default 0,
  outdoor_until_hour int not null,
  plan_label text not null,
  issued_at timestamptz not null,
  input_source text not null default 'era5',
  primary key (target_date, region_id, mode)
);

create table if not exists public.hourly_forecasts (
  target_date date not null,
  region_id text not null,
  hour int not null check (hour between 0 and 23),
  mode text not null default 'live',
  wbgt_balanced_c numeric,
  wbgt_safety_c numeric,
  category_safety text,
  observed_c numeric,
  primary key (target_date, region_id, hour, mode)
);

create table if not exists public.runs (
  run_id uuid primary key,
  issued_at timestamptz not null,
  origin_time timestamptz,
  target_date date,
  input_source text,
  model_id text,
  margin_c numeric,
  status text not null,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists daily_plans_date_idx on public.daily_plans (target_date desc);
create index if not exists hourly_forecasts_date_idx on public.hourly_forecasts (target_date desc);

alter table public.daily_plans enable row level security;
alter table public.hourly_forecasts enable row level security;
alter table public.runs enable row level security;

drop policy if exists daily_plans_public_read on public.daily_plans;
create policy daily_plans_public_read on public.daily_plans
  for select to anon using (true);

drop policy if exists hourly_forecasts_public_read on public.hourly_forecasts;
create policy hourly_forecasts_public_read on public.hourly_forecasts
  for select to anon using (true);
-- runs: intentionally no anon policy (shadow log, service-role only).
