import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, GRID_PROPS, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from "../lib/chart";
import type { AnyRecord, KpiData } from "../types";
import { DataTable } from "./DataTable";
import { InfoTip } from "./InfoTip";
import { Panel } from "./Panel";

const POLICY_ID: Record<string, string> = {
  "No forecast (timetable as planned)": "Tanpa prakiraan (jadwal tetap)",
  "Seasonal naive forecast": "Tebakan musiman",
  "ST-GNN raw forecast": "ST-GNN mentah",
  "ST-GNN Balanced": "ST-GNN terkalibrasi",
  "ST-GNN Safety-first": "ST-GNN + margin aman",
  "Oracle (observed WBGT)": "Batas ideal (tahu masa depan)",
};

const num = (value: unknown) => (typeof value === "number" ? value : Number(value));
const pct = (fraction?: number) => (fraction == null ? "–" : `${(fraction * 100).toFixed(1).replace(".", ",")}%`);
const pctOf = (percent?: number) => pct(percent == null ? undefined : percent / 100);
const dec = (value: number | undefined, digits: number) => (value == null ? "–" : value.toFixed(digits).replace(".", ","));

function Metric({ label, value, tip }: { label: string; value: string; tip?: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center text-xs text-slate-500 dark:text-slate-400">
        {label}
        {tip && <InfoTip text={tip} />}
      </dt>
      <dd className="font-mono-num text-base font-bold [overflow-wrap:anywhere] text-slate-900 sm:text-lg dark:text-slate-100">{value}</dd>
    </div>
  );
}

function Headline({ value, label, sub }: { value: string; label: string; sub: string }) {
  return (
    <div className="px-5 py-4">
      <div className="font-mono-num text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{value}</div>
      <div className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</div>
      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</div>
    </div>
  );
}

export function HasilUji({ kpi }: { kpi: KpiData }) {
  const { p1_wbgt_forecast: p1, p2_risk_category: p2, p3_red_flag_hours: p3, p4_scheduling: p4 } = kpi.summary.kpi;

  const leaderboard = kpi.leaderboard
    .slice()
    .sort((a, b) => num(a.mae) - num(b.mae))
    .slice(0, 8)
    .map((row) => ({ model: String(row.label ?? row.model), mae: num(row.mae), selected: row.model === kpi.summary.selected_model }));

  const policies = kpi.policy_comparison.map((row: AnyRecord) => {
    const name = String(row["Unnamed: 0"] ?? row[""] ?? "");
    return { name: POLICY_ID[name] ?? name, exposed: num(row.exposed_pct), ours: name.includes("Safety-first") };
  });

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden p-0">
        <div className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
          <Headline
            value={`${pctOf(p4?.baseline_exposed_pct)} → ${pctOf(p4?.safety_first_exposed_pct)}`}
            label="Sesi PJOK yang kena jam merah"
            sub={`Dengan jadwal tetap vs. mengikuti dashboard. Harganya: ${pctOf(p4?.safety_first_changed_sessions_pct)} sesi harus digeser.`}
          />
          <Headline
            value={pct(p2?.red_black_recall_safety_first)}
            label="Jam merah yang tertangkap"
            sub={`Tanpa margin aman cuma ${pct(p2?.red_black_recall_balanced)}. Alarm palsunya naik ke ${pct(p2?.false_alarm_rate_safety_first)}.`}
          />
          <Headline
            value={`${dec(p1?.test_mae_c, 2)} °C`}
            label="Rata-rata meleset per jam"
            sub={`Di jam sekolah ${dec(p1?.school_hours_mae_c, 2)} °C. Diuji di data 2024-2025 yang tidak pernah dilihat model.`}
          />
        </div>
      </Panel>

      <section className="grid gap-4 sm:grid-cols-2">
        <Panel title="Akurasi suhu">
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="MAE" value={`${dec(p1?.test_mae_c, 2)} °C`} tip="Rata-rata selisih prakiraan dengan kenyataan, semua jam." />
            <Metric label="RMSE" value={`${dec(p1?.test_rmse_c, 2)} °C`} tip="Mirip MAE, tapi kesalahan besar dihukum lebih berat." />
            <Metric label="R²" value={dec(p1?.test_r2, 3)} tip="Seberapa banyak naik-turunnya suhu yang bisa diikuti model. Maksimal 1." />
            <Metric label="Lebih baik dari tebakan musiman" value={pctOf(p1?.mae_skill_vs_seasonal_naive_pct)} tip="Penurunan galat dibanding baseline musiman sederhana." />
          </dl>
        </Panel>

        <Panel title="Ketepatan kategori">
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Macro-F1" value={dec(p2?.macro_f1_all_hours, 3)} tip="Rata-rata F1 dari empat kategori (Hijau, Kuning, Merah, Hitam)." />
            <Metric label="Jam merah tertangkap, mentah" value={pct(p2?.red_black_recall_raw)} tip="Sebelum kalibrasi. Model mentah cenderung meremehkan jam terpanas." />
            <Metric label="Setelah kalibrasi" value={pct(p2?.red_black_recall_balanced)} tip="Setelah quantile mapping per wilayah dan jam." />
            <Metric label="Dengan margin aman" value={pct(p2?.red_black_recall_safety_first)} tip="Kalibrasi ditambah 1,05 °C. Ini yang dipakai dashboard." />
          </dl>
        </Panel>

        <Panel title="Jumlah dan waktu jam merah">
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Rata-rata nyata per hari" value={`${dec(p3?.observed_mean_rfh_per_school_day, 1)} jam`} />
            <Metric label="Menurut prakiraan" value={`${dec(p3?.forecast_mean_rfh_balanced, 1)} jam`} />
            <Metric label="Jumlahnya meleset ≤ 1 jam" value={pct(p3?.count_within_one_hour)} tip="Persentase hari yang jumlah jam merahnya pas atau selisih satu jam." />
            <Metric label="Jam mulainya meleset ≤ 1 jam" value={pct(p3?.first_red_hour_within_one_hour)} tip="Persentase hari yang tebakan jam merah pertamanya pas atau selisih satu jam." />
          </dl>
        </Panel>

        <Panel title="Dampak ke jadwal">
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Kena panas, jadwal tetap" value={pctOf(p4?.baseline_exposed_pct)} tip="Sesi PJOK 2 jam yang jatuh di jam Merah/Hitam kalau jadwal tidak diubah." />
            <Metric label="Kena panas, ikut dashboard" value={pctOf(p4?.safety_first_exposed_pct)} />
            <Metric label="Sesi yang digeser" value={pctOf(p4?.safety_first_changed_sessions_pct)} tip="Dipindah ke pagi, dibuat lebih ringan, atau dibawa ke dalam ruangan." />
            <Metric label="Batas tidak kebablasan" value={pct(p4?.cutoff_not_later_than_observed)} tip="Persentase hari yang batas jam aman dari dashboard tidak lebih lambat dari kenyataan." />
          </dl>
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="Peringkat model" note="MAE di data uji, makin pendek makin baik. Yang dipakai ditandai biru.">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leaderboard} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid {...GRID_PROPS} vertical horizontal={false} />
                <XAxis type="number" domain={[0.55, "auto"]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => v.toFixed(2)} />
                <YAxis type="category" dataKey="model" width={180} tick={AXIS_TICK} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} formatter={(value: number) => `${value.toFixed(4)} °C`} cursor={{ fill: "rgba(148,163,184,0.12)" }} />
                <Bar dataKey="mae" name="MAE" radius={[0, 4, 4, 0]}>
                  {leaderboard.map((row) => (
                    <Cell key={row.model} fill={row.selected ? "#2563eb" : "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Jujur saja: selisihnya tipis. Dari 3 seed, graf elevasi (0,6189 ± 0,0009 °C) seri dengan GRU tanpa graf (0,6204 ± 0,0043 °C). Kelebihannya, hasilnya paling stabil
            antar-seed dan selalu lebih baik dari graf acak.
          </p>
        </Panel>

        <Panel title="Sesi yang kena panas, per cara penjadwalan" note="Persentase sesi PJOK yang tetap jalan saat jam Merah/Hitam.">
          <div className="space-y-2.5">
            {policies.map((row, i) => (
              <div key={row.name}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span className={row.ours ? "font-semibold text-slate-900 dark:text-slate-100" : "text-slate-600 dark:text-slate-300"}>{row.name}</span>
                  <span className="font-mono-num font-semibold text-slate-800 dark:text-slate-200">{dec(row.exposed, 1)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="animate-pop h-full origin-left rounded-full"
                    style={{ "--i": i, width: `${Math.min(100, row.exposed)}%`, backgroundColor: row.ours ? "#2563eb" : "#94a3b8" } as React.CSSProperties}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <Panel title="Precision dan recall per kategori" note="Dengan margin aman. Recall Merah dan Hitam sengaja dibuat tinggi, precision-nya jadi korban.">
        <DataTable
          records={kpi.precision_recall.filter((row) => String(row.forecast).includes("Safety"))}
          columns={["category", "precision", "recall", "f1"]}
        />
      </Panel>

      <section className="space-y-4">
        {[
          ["/img/22_summary_four_pillars.png", "Ringkasan empat pilar hasil uji"],
          ["/img/16_p4_policy_comparison.png", "Keamanan vs. jumlah sesi yang harus digeser"],
        ].map(([src, caption]) => (
          <Panel key={src} className="overflow-hidden p-0">
            <a href={src} target="_blank" rel="noreferrer" title="Buka ukuran penuh">
              <img src={src} alt={caption} className="w-full bg-white" loading="lazy" />
            </a>
            <p className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">{caption}. Dari notebook pengujian, klik gambar untuk ukuran penuh.</p>
          </Panel>
        ))}
      </section>
    </div>
  );
}
