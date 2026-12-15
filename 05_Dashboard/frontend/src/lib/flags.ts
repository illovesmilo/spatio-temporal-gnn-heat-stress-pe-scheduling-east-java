import { useMemo } from "react";
import { useI18n } from "../i18n";
import { flagText } from "../i18n/flags";
import type { DailyPlan } from "../types";
import { skyIdOf } from "./sky";

export const FLAG_COLOR: Record<string, string> = {
  Green: "#2E8B57",
  Yellow: "#E6B800",
  Red: "#C0392B",
  Black: "#262626",
};

export const FLAG_ORDER = ["Green", "Yellow", "Red", "Black"];
export const SCHOOL_HOURS = [7, 8, 9, 10, 11, 12, 13, 14];
export const SCHOOL_END = 15;

export const hh = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

export function flagOf(wbgt: number): string {
  if (wbgt < 27.8) return "Green";
  if (wbgt < 30.6) return "Yellow";
  if (wbgt < 33.4) return "Red";
  return "Black";
}

export function isSchoolDay(plan: DailyPlan): boolean {
  return plan.school_day !== false;
}

export function cutoffColor(cutoff: number): string {
  const t = Math.min(1, Math.max(0, (cutoff - 7) / 8));
  return `hsl(${Math.round(t * 120)} 55% 42%)`;
}

// Language-bound helpers for category names, plan labels, dates and hours.
export function useFlags() {
  const { lang, locale } = useI18n();

  return useMemo(() => {
    const text = flagText[lang];
    const fmtHour = (hour: number) => (hour >= SCHOOL_END ? text.allDay : hh(hour));

    return {
      meta: (label?: string) => {
        const key = label && label in FLAG_COLOR ? label : "Green";
        return { color: FLAG_COLOR[key], ...text.flags[key] };
      },
      planLabel: (code: string) => text.plans[code] ?? code,
      mood: (category?: string | null) => text.moods[skyIdOf(category)],
      fmtHour,
      fmtDate: (date: string, withYear = true) =>
        new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
          weekday: "long",
          day: "numeric",
          month: "short",
          ...(withYear ? { year: "numeric" } : {}),
        }),
      sentence: (plan: DailyPlan) => {
        const cut = plan.outdoor_until_hour;
        if (cut >= SCHOOL_END) return text.safeAllDay;
        if (cut <= 7) return text.tooHot;
        return text.safeUntil(hh(cut));
      },
    };
  }, [lang, locale]);
}
