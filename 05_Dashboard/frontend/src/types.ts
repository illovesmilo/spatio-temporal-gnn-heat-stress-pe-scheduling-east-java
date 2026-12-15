export type Mode = "archive" | "live";

export interface DailyPlan {
  target_date: string;
  weekday?: string;
  school_day?: boolean;
  region_id: string;
  region_name: string;
  mode: Mode;
  forecast_max_wbgt_safety_c: number;
  forecast_max_wbgt_balanced_c?: number;
  observed_max_wbgt_c?: number;
  forecast_worst_category: string;
  observed_worst_category?: string;
  red_black_hours: number[];
  red_black_count: number;
  outdoor_until_hour: number;
  observed_outdoor_until_hour?: number;
  plan_label: string;
  observed_plan?: string;
  issued_at: string;
  input_source: string;
}

export interface HourlyRow {
  region_id: string;
  hour: number;
  wbgt_balanced_c: number;
  wbgt_safety_c: number;
  category_safety: string;
  observed_c: number | null;
}

export type AnyRecord = Record<string, unknown>;

export interface KpiData {
  summary: {
    selected_model: string;
    test_period: string[];
    safety_margin_c: number;
    kpi: Record<string, Record<string, number>>;
  };
  leaderboard: AnyRecord[];
  ablation_main: AnyRecord[];
  ablation_secondary: AnyRecord[];
  policy_comparison: AnyRecord[];
  precision_recall: AnyRecord[];
  red_flag_by_region: AnyRecord[];
  mae_by_region: AnyRecord[];
}

export interface GraphNode {
  id: string;
  name: string;
  is_city: boolean;
  lat: number;
  lon: number;
  elevation: number;
}

export interface GraphEdge {
  src: string;
  dst: string;
  w: number;
  diff_m?: number;
  km?: number;
  rel?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  elevation: GraphEdge[];
  adjacent: GraphEdge[];
  combined: GraphEdge[];
}

export interface MethodologyData {
  graph_summary: AnyRecord;
  graph_characteristics: AnyRecord[];
  selected_config: AnyRecord;
  cutoff_by_region_month: AnyRecord[];
  recommendations_by_region_month: AnyRecord[];
  multiseed: Record<string, Record<string, AnyRecord[]>>;
}

export interface LiveSnapshot {
  issued_at: string;
  origin_time: string;
  target_date: string;
  input_source: string;
  plans: DailyPlan[];
}
