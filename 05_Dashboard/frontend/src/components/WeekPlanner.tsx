import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AXIS_TICK, GRID_PROPS, TOOLTIP_LABEL_STYLE, TOOLTIP_STYLE } from "../lib/chart";
import { useI18n, useText } from "../i18n";
import { weekText } from "../i18n/week";
import { cutoffColor, hh, isSchoolDay, useFlags } from "../lib/flags";
import type { AnyRecord, DailyPlan, Mode } from "../types";
import { CategoryBadge } from "./CategoryBadge";
import { Panel } from "./Panel";

// Month column keys in the cutoff data.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface Props {
  mode: Mode;
  weekDates: string[];
  plansByDate: Map<string, DailyPlan>;
  selectedDate: string;
  onPickDate: (date: string) => void;
  cutoffRecords: AnyRecord[];
  selectedRegionName: string;
}

export function WeekPlanner({ mode, weekDates, plansByDate, selectedDate, onPickDate, cutoffRecords, selectedRegionName }: Props) {
  const s = useText(weekText);
  const flags = useFlags();
  const { locale } = useI18n();
  const monthLabel = (key: string) => {
    const index = MONTHS.indexOf(key);
    return index < 0 ? key : new Date(2000, index, 1).toLocaleDateString(locale, { month: "short" });
  };

  const regionKey = cutoffRecords[0] ? Object.keys(cutoffRecords[0])[0] : "region_name";
  const monthKeys = cutoffRecords[0] ? Object.keys(cutoffRecords[0]).filter((key) => key !== regionKey) : [];
  const selectedRow = cutoffRecords.find((row) => String(row[regionKey]) === selectedRegionName);
  const monthBars = selectedRow
    ? monthKeys.map((month) => ({ month: monthLabel(month), cutoff: Number(selectedRow[month]) })).filter((d) => Number.isFinite(d.cutoff))
    : [];

  return (
    <div className="space-y-4">
      <Panel
        title={s.title(selectedRegionName)}
        note={mode === "archive" ? s.noteArchive : s.noteLive}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
          {weekDates.map((date, i) => {
            const plan = plansByDate.get(date);
            const selected = date === selectedDate;
            return (
              <button
                key={date}
                type="button"
                disabled={!plan}
                onClick={() => onPickDate(date)}
                style={{ "--i": i } as React.CSSProperties}
                className={`animate-pop rounded-xl border p-3 text-left transition-all ${
                  selected ? "border-sky-500 ring-2 ring-sky-500/20" : "border-slate-200 dark:border-slate-700/80"
                } ${
                  plan
                    ? "bg-white enabled:hover:-translate-y-0.5 enabled:hover:shadow-md dark:bg-slate-800/60"
                    : "bg-slate-50 text-slate-400 dark:bg-slate-800/20 dark:text-slate-500"
                }`}
                aria-pressed={selected}
              >
                <div className="text-xs font-semibold text-slate-500 capitalize dark:text-slate-400">{flags.fmtDate(date, false)}</div>
                {plan && isSchoolDay(plan) ? (
                  <>
                    <div className="mt-2">
                      <CategoryBadge label={plan.forecast_worst_category} withAction={false} />
                    </div>
                    <div className="font-mono-num mt-2.5 text-lg font-bold text-slate-900 dark:text-slate-100">{flags.fmtHour(plan.outdoor_until_hour)}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{flags.planLabel(plan.plan_label)}</div>
                  </>
                ) : (
                  <div className="mt-2 text-sm font-medium">{plan ? s.noSchool : s.notYet}</div>
                )}
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel
        title={s.monthlyTitle}
        note={s.monthlyNote}
        tip={s.monthlyTip}
      >
        {cutoffRecords.length === 0 ? (
          <div className="skeleton h-64 rounded-xl" />
        ) : (
          <>
            <div className="hidden max-h-[520px] overflow-auto lg:block">
              <table className="min-w-full border-separate border-spacing-0.5 text-center text-xs">
                <thead className="sticky top-0 bg-white dark:bg-slate-900">
                  <tr className="text-slate-500 dark:text-slate-400">
                    <th className="px-2 py-1.5 text-left font-semibold">{s.regionCol}</th>
                    {monthKeys.map((month) => (
                      <th key={month} className="px-2 py-1.5 font-semibold">
                        {monthLabel(month)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cutoffRecords.map((row) => {
                    const mine = String(row[regionKey]) === selectedRegionName;
                    return (
                      <tr key={String(row[regionKey])} className={mine ? "font-bold" : ""}>
                        <td className={`rounded px-2 py-1 text-left whitespace-nowrap ${mine ? "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200" : "text-slate-700 dark:text-slate-300"}`}>
                          {String(row[regionKey])}
                        </td>
                        {monthKeys.map((month) => {
                          const value = Number(row[month]);
                          return (
                            <td
                              key={month}
                              className={`font-mono-num rounded px-2 py-1 font-semibold text-white ${mine ? "ring-2 ring-sky-500 ring-inset" : ""}`}
                              style={{ backgroundColor: cutoffColor(value) }}
                              title={`${row[regionKey]}, ${monthLabel(month)}: ${flags.fmtHour(value)}`}
                            >
                              {value}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="lg:hidden">
              <div className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">{selectedRegionName}</div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthBars} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid {...GRID_PROPS} />
                    <XAxis dataKey="month" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                    <YAxis domain={[6, 15]} tick={AXIS_TICK} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} formatter={(value: number) => flags.fmtHour(value)} cursor={{ fill: "rgba(148,163,184,0.12)" }} />
                    <Bar dataKey="cutoff" name={s.safeUntil} radius={[4, 4, 0, 0]}>
                      {monthBars.map((d) => (
                        <Cell key={d.month} fill={cutoffColor(d.cutoff)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{s.axisNote(hh(7), hh(15))}</p>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
