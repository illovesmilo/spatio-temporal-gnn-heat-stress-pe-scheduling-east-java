import type { DailyPlan, GraphData, HourlyRow, KpiData, MethodologyData, Mode } from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.json() as Promise<T>;
}

export const fetchArchiveDaily = () => fetchJson<DailyPlan[]>("/data/daily.json");
export const fetchKpi = () => fetchJson<KpiData>("/data/kpi.json");
export const fetchMethodology = () => fetchJson<MethodologyData>("/data/methodology.json");
export const fetchGraph = () => fetchJson<GraphData>("/data/graph.json");
export const fetchHourlyArchive = (date: string) => fetchJson<HourlyRow[]>(`/data/hourly/${date}.json`);

async function supabaseGet(table: string, query: string): Promise<unknown> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_ANON!, Authorization: `Bearer ${SUPABASE_ANON}` },
  });
  if (!response.ok) throw new Error(`supabase ${response.status}`);
  return response.json();
}

export interface LiveData {
  plans: DailyPlan[];
  targetDate: string | null;
  issuedAt: string | null;
  inputSource: string | null;
  source: "supabase" | "snapshot" | "none";
}

export async function fetchLiveDaily(): Promise<LiveData> {
  if (SUPABASE_URL && SUPABASE_ANON) {
    try {
      const rows = (await supabaseGet(
        "daily_plans",
        "select=*&mode=eq.live&order=target_date.desc,region_id.asc",
      )) as DailyPlan[];
      if (rows.length) {
        return { plans: rows, targetDate: rows[0].target_date, issuedAt: rows[0].issued_at, inputSource: rows[0].input_source, source: "supabase" };
      }
    } catch {
      // fall through to snapshot
    }
  }

  try {
    const snapshot = await fetchJson<{ issued_at: string; target_date: string; input_source: string; plans: DailyPlan[] }>(
      "/data/live/latest_plan.json",
    );
    return { plans: snapshot.plans, targetDate: snapshot.target_date, issuedAt: snapshot.issued_at, inputSource: snapshot.input_source, source: "snapshot" };
  } catch {
    return { plans: [], targetDate: null, issuedAt: null, inputSource: null, source: "none" };
  }
}

export async function fetchLiveHourly(date: string): Promise<HourlyRow[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON) return [];
  const rows = (await supabaseGet(
    "hourly_forecasts",
    `select=region_id,hour,wbgt_balanced_c,wbgt_safety_c,category_safety,observed_c&mode=eq.live&target_date=eq.${date}&order=region_id.asc,hour.asc`,
  )) as HourlyRow[];
  return rows;
}

export const hourlyForMode = (mode: Mode, date: string) =>
  mode === "archive" ? fetchHourlyArchive(date) : fetchLiveHourly(date);
