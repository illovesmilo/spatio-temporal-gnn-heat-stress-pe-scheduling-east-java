import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { AnyRecord, KpiData } from "../types";
import { DataTable, fmtCell } from "./DataTable";

function rowName(row: AnyRecord): string {
  return String(row[""] ?? row.model ?? row.Model ?? row.scenario ?? "");
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-lg font-bold">{value}</dd>
    </div>
  );
}

const pct = (value: number | undefined) => (value == null ? "—" : `${(value * 100).toFixed(1)}%`);
const num = (value: unknown) => (typeof value === "number" ? value : Number(value));

export function HasilUji({ kpi }: { kpi: KpiData }) {
  const p = kpi.summary.kpi;
  const leaderboard = kpi.leaderboard
    .slice()
    .sort((a, b) => num(a.mae) - num(b.mae))
    .slice(0, 8)
    .map((row) => ({ model: String(row.label ?? row.model), mae: num(row.mae) }));

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">P1 · Prakiraan WBGT</h3>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Test MAE" value={`${p.p1_wbgt_forecast?.test_mae_c?.toFixed(2) ?? "—"} °C`} />
            <Metric label="RMSE" value={`${p.p1_wbgt_forecast?.test_rmse_c?.toFixed(2) ?? "—"} °C`} />
            <Metric label="R²" value={p.p1_wbgt_forecast?.test_r2?.toFixed(3) ?? "—"} />
            <Metric label="MAE jam sekolah" value={`${p.p1_wbgt_forecast?.school_hours_mae_c?.toFixed(2) ?? "—"} °C`} />
            <Metric label="Skill vs naive" value={pct(p.p1_wbgt_forecast?.mae_skill_vs_seasonal_naive_pct != null ? p.p1_wbgt_forecast.mae_skill_vs_seasonal_naive_pct / 100 : undefined)} />
            <Metric label="Model terpilih" value={kpi.summary.selected_model.replace("STGNN_", "").replace("_seed42", "")} />
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">P2 · Kategori risiko</h3>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Macro-F1 (semua jam)" value={p.p2_risk_category?.macro_f1_all_hours?.toFixed(3) ?? "—"} />
            <Metric label="Recall Merah raw" value={pct(p.p2_risk_category?.red_black_recall_raw)} />
            <Metric label="Recall Balanced" value={pct(p.p2_risk_category?.red_black_recall_balanced)} />
            <Metric label="Recall Safety-first" value={pct(p.p2_risk_category?.red_black_recall_safety_first)} />
            <Metric label="False alarm Safety-first" value={pct(p.p2_risk_category?.false_alarm_rate_safety_first)} />
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">P3 · Jam Merah</h3>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Rata-rata/hari (observasi)" value={p.p3_red_flag_hours?.observed_mean_rfh_per_school_day?.toFixed(2) ?? "—"} />
            <Metric label="Forecast Balanced" value={p.p3_red_flag_hours?.forecast_mean_rfh_balanced?.toFixed(2) ?? "—"} />
            <Metric label="Jumlah ±1 jam benar" value={pct(p.p3_red_flag_hours?.count_within_one_hour)} />
            <Metric label="Jam Merah pertama ±1 jam" value={pct(p.p3_red_flag_hours?.first_red_hour_within_one_hour)} />
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">P4 · Jadwal PJOK</h3>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Sesi terpapar (tanpa forecast)" value={pct(p.p4_scheduling?.baseline_exposed_pct != null ? p.p4_scheduling.baseline_exposed_pct / 100 : undefined)} />
            <Metric label="Safety-first" value={pct(p.p4_scheduling?.safety_first_exposed_pct != null ? p.p4_scheduling.safety_first_exposed_pct / 100 : undefined)} />
            <Metric label="Sesi diubah" value={pct(p.p4_scheduling?.safety_first_changed_sessions_pct != null ? p.p4_scheduling.safety_first_changed_sessions_pct / 100 : undefined)} />
            <Metric label="Cut-off tidak lebih lambat" value={pct(p.p4_scheduling?.cutoff_not_later_than_observed)} />
          </dl>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">Leaderboard test (MAE °C, makin kecil makin baik)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leaderboard} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 12 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis type="number" domain={[0.55, 0.8]} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="model" width={190} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => `${Number(value).toFixed(4)} °C`} />
                <Bar dataKey="mae" name="MAE" fill="#2F5DA8" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Model dipilih dari validasi 2023 (bukan test). Di test, GRU tanpa graf selisih sangat tipis dari STGNN terpilih — dibahas di Metodologi (ablasi A–F + multiseed).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 font-bold">Efek kebijakan jadwal (sesi terpapar Merah/Hitam saat kejadian)</h3>
          <div className="space-y-2">
            {kpi.policy_comparison.map((row, index) => (
              <div key={index}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span className="font-medium">{rowName(row)}</span>
                  <span className="font-bold">{fmtCell(row.exposed_pct)}%</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, num(row.exposed_pct))}%`, backgroundColor: index === 0 ? "#94a3b8" : "#C0392B" }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">Baseline timetable tetap 42,9% sesi terpapar; Safety-first menurunkannya ke 5,7% dengan 62,7% sesi diubah.</p>
        </div>
      </section>

      <DataTable records={kpi.ablation_main} caption="Ablasi utama A–F (detail di Metodologi)" columns={["ID", "Model", "Edges", "Validation MAE", "Test MAE", "Macro-F1", "High-risk recall"]} />
      <DataTable records={kpi.precision_recall.filter((row) => String(row.forecast).includes("Safety"))} caption="Precision/recall kategori — Safety-first" columns={["category", "precision", "recall", "f1"]} />

      <section className="grid gap-4 lg:grid-cols-2">
        <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img src="/img/22_summary_four_pillars.png" alt="Ringkasan empat pilar hasil" className="w-full" loading="lazy" />
          <figcaption className="px-4 py-2 text-xs text-slate-500">Ringkasan empat pilar (gambar dari notebook pengujian).</figcaption>
        </figure>
        <figure className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img src="/img/16_p4_policy_comparison.png" alt="Perbandingan kebijakan penjadwalan PJOK" className="w-full" loading="lazy" />
          <figcaption className="px-4 py-2 text-xs text-slate-500">Trade-off keamanan vs gangguan jadwal (gambar dari notebook pengujian).</figcaption>
        </figure>
      </section>
    </div>
  );
}
