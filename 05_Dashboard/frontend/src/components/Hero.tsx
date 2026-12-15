import { CalendarOff } from "lucide-react";
import { fmtNum, useI18n, useText } from "../i18n";
import { heroText } from "../i18n/today";
import { SCHOOL_END, hh, isSchoolDay, useFlags } from "../lib/flags";
import type { DailyPlan } from "../types";
import { useCountUp } from "../lib/useCountUp";
import { CategoryBadge } from "./CategoryBadge";
import { ConditionIcon } from "./ConditionIcon";
import { InfoTip } from "./InfoTip";
import { PANEL_CLASS, Panel } from "./Panel";

function Stat({ label, tip, value }: { label: string; tip: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
      <dt className="flex items-center text-xs font-medium text-slate-500 dark:text-slate-400">
        {label}
        <InfoTip text={tip} />
      </dt>
      <dd className="font-mono-num mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  );
}

function redHoursText(hours: number[], s: { none: string }): string {
  if (!hours.length) return s.none;
  const contiguous = hours.every((h, i) => i === 0 || h === hours[i - 1] + 1);
  if (contiguous && hours.length > 1) return `${hh(hours[0])} – ${hh(hours[hours.length - 1] + 1)}`;
  return hours.map(hh).join(", ");
}

export function Hero({ plan }: { plan: DailyPlan | null }) {
  const s = useText(heroText);
  const flags = useFlags();
  const { locale } = useI18n();
  const peak = useCountUp(plan?.forecast_max_wbgt_safety_c ?? 0, 1100, 20);

  if (!plan) {
    return (
      <Panel className="p-5">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <CalendarOff className="h-5 w-5" aria-hidden="true" />
          <p className="font-medium">{s.noPlan}</p>
        </div>
      </Panel>
    );
  }

  if (!isSchoolDay(plan)) {
    return (
      <Panel className="p-5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {plan.region_name} · {flags.fmtDate(plan.target_date)}
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">{s.weekendTitle}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.weekendBody}</p>
      </Panel>
    );
  }

  const meta = flags.meta(plan.forecast_worst_category);
  const cut = plan.outdoor_until_hour;
  const accent = plan.forecast_worst_category === "Black" ? "#52525b" : meta.color;

  return (
    <section className={`${PANEL_CLASS} relative overflow-hidden`}>
      <div className="absolute inset-y-0 left-0 w-1.5" style={{ backgroundColor: accent }} aria-hidden="true" />
      <div className="grid gap-5 p-5 pl-6 sm:p-6 sm:pl-7 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {plan.region_name} · {flags.fmtDate(plan.target_date)}
          </p>
          <div className="mt-1 flex items-end gap-4">
            <span className="font-mono-num text-6xl leading-none font-light tracking-tighter text-slate-900 sm:text-7xl dark:text-white">
              {fmtNum(peak, locale)}°
            </span>
            <div className="pb-1.5">
              <div className="text-lg leading-tight font-bold text-slate-900 dark:text-white">{flags.mood(plan.forecast_worst_category)}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{s.peakCaption}</div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <CategoryBadge label={plan.forecast_worst_category} />
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{flags.planLabel(plan.plan_label)}</span>
          </div>
          <h2 className="mt-2.5 max-w-2xl text-lg leading-snug font-semibold tracking-tight text-balance text-slate-800 sm:text-xl dark:text-slate-100">
            {flags.sentence(plan)}
          </h2>
        </div>

        <div className="flex items-center gap-4 md:flex-col md:items-stretch">
          <ConditionIcon category={plan.forecast_worst_category} className="h-24 w-24 shrink-0 self-center sm:h-28 sm:w-28" />
          <div className="flex-1 rounded-2xl border border-slate-200/80 bg-white/60 px-5 py-3 dark:border-slate-700/70 dark:bg-slate-800/40">
            <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
              {cut >= SCHOOL_END ? s.safeAllDay : cut <= 7 ? s.indoorOnly : s.safeUntil}
            </span>
            <span className="font-mono-num text-3xl font-bold tracking-tight" style={{ color: cut >= SCHOOL_END ? "#2E8B57" : cut <= 7 ? accent : undefined }}>
              {cut <= 7 ? s.indoor : flags.fmtHour(cut)}
            </span>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-2 border-t border-slate-100 p-3 sm:grid-cols-3 sm:px-6 dark:border-slate-800">
        <Stat
          label={s.noMargin}
          tip={s.noMarginTip}
          value={plan.forecast_max_wbgt_balanced_c != null ? `${fmtNum(plan.forecast_max_wbgt_balanced_c, locale)} °C` : "–"}
        />
        <Stat
          label={s.redHours}
          tip={s.redHoursTip}
          value={redHoursText(plan.red_black_hours, s)}
        />
        {plan.observed_max_wbgt_c != null ? (
          <Stat
            label={s.actual}
            tip={s.actualTip}
            value={`${fmtNum(plan.observed_max_wbgt_c, locale)} °C · ${flags.meta(plan.observed_worst_category).name}`}
          />
        ) : (
          <Stat label={s.issued} tip={s.issuedTip} value={plan.issued_at.slice(5, 16).replace("T", " ")} />
        )}
      </dl>
    </section>
  );
}
