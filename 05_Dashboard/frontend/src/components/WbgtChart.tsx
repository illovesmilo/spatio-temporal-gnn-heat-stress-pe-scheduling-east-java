import { Area, CartesianGrid, ComposedChart, Legend, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, GRID_PROPS, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from "../lib/chart";
import { fmtNum, useI18n, useText } from "../i18n";
import { chartText } from "../i18n/chart";
import { FLAG_COLOR, FLAG_ORDER, hh, useFlags } from "../lib/flags";
import type { HourlyRow } from "../types";
import { Panel } from "./Panel";

const BANDS: [string, number, number][] = [
  ["Green", 20, 27.8],
  ["Yellow", 27.8, 30.6],
  ["Red", 30.6, 33.4],
  ["Black", 33.4, 40],
];

export function WbgtChart({ rows, showObserved }: { rows: HourlyRow[]; showObserved: boolean }) {
  const s = useText(chartText);
  const flags = useFlags();
  const { locale } = useI18n();

  if (!rows.length) {
    return (
      <Panel title={s.emptyTitle}>
        <p className="text-sm text-slate-500 dark:text-slate-400">{s.empty}</p>
      </Panel>
    );
  }

  const points = rows
    .slice()
    .sort((a, b) => a.hour - b.hour)
    .map((row) => ({
      hour: hh(row.hour),
      safety: row.wbgt_safety_c,
      balanced: row.wbgt_balanced_c,
      observed: showObserved ? row.observed_c : null,
    }));

  return (
    <Panel
      title={s.title}
      note={showObserved ? s.noteObserved : s.note}
      tip={s.tip}
      action={
        <div className="flex flex-wrap gap-1.5">
          {FLAG_ORDER.map((label) => (
            <span key={label} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: FLAG_COLOR[label] }} />
              {flags.meta(label).name}
            </span>
          ))}
        </div>
      }
    >
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="safetyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dc2626" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#dc2626" stopOpacity={0} />
              </linearGradient>
            </defs>
            {BANDS.map(([label, y1, y2]) => (
              <ReferenceArea key={label} y1={y1} y2={y2} fill={FLAG_COLOR[label]} fillOpacity={label === "Yellow" ? 0.1 : 0.07} ifOverflow="hidden" />
            ))}
            <CartesianGrid {...GRID_PROPS} />
            {[27.8, 30.6, 33.4].map((y) => (
              <ReferenceLine key={y} y={y} stroke="#94a3b8" strokeOpacity={0.6} strokeDasharray="4 4" ifOverflow="hidden" />
            ))}
            <XAxis dataKey="hour" tick={AXIS_TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis domain={["dataMin - 1", "dataMax + 1"]} tick={AXIS_TICK} tickLine={false} axisLine={false} unit="°" tickFormatter={(v: number) => v.toFixed(0)} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelStyle={TOOLTIP_LABEL_STYLE}
              formatter={(value: number) => `${fmtNum(Number(value), locale)} °C`}
            />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 4 }} />
            <Area type="monotone" dataKey="safety" name={s.safety} stroke="#dc2626" strokeWidth={2.5} fill="url(#safetyFill)" dot={false} activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="balanced" name={s.balanced} stroke="#3b82f6" strokeWidth={2} strokeDasharray="6 4" dot={false} />
            {showObserved && (
              <Line type="monotone" dataKey="observed" name={s.observed} stroke="#64748b" strokeWidth={2} dot={false} connectNulls />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
