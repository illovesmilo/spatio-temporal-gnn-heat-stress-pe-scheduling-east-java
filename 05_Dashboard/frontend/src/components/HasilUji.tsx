import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtNum, useI18n, useText } from "../i18n";
import { resultsText } from "../i18n/results";
import { AXIS_TICK, GRID_PROPS, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from "../lib/chart";
import type { AnyRecord, KpiData } from "../types";
import { DataTable } from "./DataTable";
import { InfoTip } from "./InfoTip";
import { Panel } from "./Panel";

const num = (value: unknown) => (typeof value === "number" ? value : Number(value));

function numberFormat(locale: string) {
  const dec = (value: number | undefined, digits: number) =>
    value == null ? "–" : fmtNum(value, locale, digits);
  const pct = (fraction?: number) => (fraction == null ? "–" : `${dec(fraction * 100, 1)}%`);
  const pctOf = (percent?: number) => pct(percent == null ? undefined : percent / 100);
  return { dec, pct, pctOf };
}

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
  const s = useText(resultsText);
  const { dec, pct, pctOf } = numberFormat(useI18n().locale);
  const { p1_wbgt_forecast: p1, p2_risk_category: p2, p3_red_flag_hours: p3, p4_scheduling: p4 } = kpi.summary.kpi;

  const leaderboard = kpi.leaderboard
    .slice()
    .sort((a, b) => num(a.mae) - num(b.mae))
    .slice(0, 8)
    .map((row) => ({ model: String(row.label ?? row.model), mae: num(row.mae), selected: row.model === kpi.summary.selected_model }));

  const policies = kpi.policy_comparison.map((row: AnyRecord) => {
    const name = String(row["Unnamed: 0"] ?? row[""] ?? "");
    return { name: s.policies[name] ?? name, exposed: num(row.exposed_pct), ours: name.includes("Safety-first") };
  });

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden p-0">
        <div className="grid divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
          <Headline
            value={`${pctOf(p4?.baseline_exposed_pct)} → ${pctOf(p4?.safety_first_exposed_pct)}`}
            label={s.exposedLabel}
            sub={s.exposedSub(pctOf(p4?.safety_first_changed_sessions_pct))}
          />
          <Headline
            value={pct(p2?.red_black_recall_safety_first)}
            label={s.caughtLabel}
            sub={s.caughtSub(pct(p2?.red_black_recall_balanced), pct(p2?.false_alarm_rate_safety_first))}
          />
          <Headline
            value={`${dec(p1?.test_mae_c, 2)} °C`}
            label={s.maeLabel}
            sub={s.maeSub(dec(p1?.school_hours_mae_c, 2))}
          />
        </div>
      </Panel>

      <section className="grid gap-4 sm:grid-cols-2">
        <Panel title={s.accuracyTitle}>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="MAE" value={`${dec(p1?.test_mae_c, 2)} °C`} tip={s.maeTip} />
            <Metric label="RMSE" value={`${dec(p1?.test_rmse_c, 2)} °C`} tip={s.rmseTip} />
            <Metric label="R²" value={dec(p1?.test_r2, 3)} tip={s.r2Tip} />
            <Metric label={s.skillLabel} value={pctOf(p1?.mae_skill_vs_seasonal_naive_pct)} tip={s.skillTip} />
          </dl>
        </Panel>

        <Panel title={s.categoryTitle}>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label="Macro-F1" value={dec(p2?.macro_f1_all_hours, 3)} tip={s.macroF1Tip} />
            <Metric label={s.rawLabel} value={pct(p2?.red_black_recall_raw)} tip={s.rawTip} />
            <Metric label={s.balancedLabel} value={pct(p2?.red_black_recall_balanced)} tip={s.balancedTip} />
            <Metric label={s.safetyLabel} value={pct(p2?.red_black_recall_safety_first)} tip={s.safetyTip} />
          </dl>
        </Panel>

        <Panel title={s.countTitle}>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label={s.observedLabel} value={s.hours(dec(p3?.observed_mean_rfh_per_school_day, 1))} />
            <Metric label={s.forecastLabel} value={s.hours(dec(p3?.forecast_mean_rfh_balanced, 1))} />
            <Metric label={s.countLabel} value={pct(p3?.count_within_one_hour)} tip={s.countTip} />
            <Metric label={s.firstLabel} value={pct(p3?.first_red_hour_within_one_hour)} tip={s.firstTip} />
          </dl>
        </Panel>

        <Panel title={s.scheduleTitle}>
          <dl className="grid grid-cols-2 gap-3">
            <Metric label={s.baselineLabel} value={pctOf(p4?.baseline_exposed_pct)} tip={s.baselineTip} />
            <Metric label={s.followLabel} value={pctOf(p4?.safety_first_exposed_pct)} />
            <Metric label={s.changedLabel} value={pctOf(p4?.safety_first_changed_sessions_pct)} tip={s.changedTip} />
            <Metric label={s.cutoffLabel} value={pct(p4?.cutoff_not_later_than_observed)} tip={s.cutoffTip} />
          </dl>
        </Panel>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title={s.rankingTitle} note={s.rankingNote}>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leaderboard} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                <CartesianGrid {...GRID_PROPS} vertical horizontal={false} />
                <XAxis type="number" domain={[0.55, "auto"]} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => dec(v, 2)} />
                <YAxis type="category" dataKey="model" width={180} tick={AXIS_TICK} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} formatter={(value: number) => `${dec(value, 4)} °C`} cursor={{ fill: "rgba(148,163,184,0.12)" }} />
                <Bar dataKey="mae" name="MAE" radius={[0, 4, 4, 0]}>
                  {leaderboard.map((row) => (
                    <Cell key={row.model} fill={row.selected ? "#2563eb" : "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{s.rankingFootnote}</p>
        </Panel>

        <Panel title={s.policyTitle} note={s.policyNote}>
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

      <Panel title={s.prTitle} note={s.prNote}>
        <DataTable
          records={kpi.precision_recall.filter((row) => String(row.forecast).includes("Safety"))}
          columns={["category", "precision", "recall", "f1"]}
        />
      </Panel>

      <section className="space-y-4">
        {[
          ["/img/22_summary_four_pillars.png", s.pillarsFigure],
          ["/img/16_p4_policy_comparison.png", s.policyFigure],
        ].map(([src, caption]) => (
          <Panel key={src} className="overflow-hidden p-0">
            <a href={src} target="_blank" rel="noreferrer" title={s.openFull}>
              <img src={src} alt={caption} className="w-full bg-white" loading="lazy" />
            </a>
            <p className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">{caption}. {s.figureNote}</p>
          </Panel>
        ))}
      </section>
    </div>
  );
}
