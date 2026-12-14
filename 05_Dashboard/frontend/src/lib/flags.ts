import type { DailyPlan } from "../types";

export const FLAG_META: Record<string, { color: string; range: string; guideline: string; short: string }> = {
  Green: { color: "#2E8B57", range: "< 27,8 °C", guideline: "Normal activity", short: "Normal" },
  Yellow: { color: "#E6B800", range: "27,8–<30,6 °C", guideline: "Extra water breaks", short: "Tambah air" },
  Red: { color: "#C0392B", range: "30,6–<33,4 °C", guideline: "Shorter & lighter session", short: "Ringankan" },
  Black: { color: "#262626", range: "≥ 33,4 °C", guideline: "Move indoors / reschedule", short: "Indoor" },
};

export const FLAG_ORDER = ["Green", "Yellow", "Red", "Black"];
export const SCHOOL_HOURS = [7, 8, 9, 10, 11, 12, 13, 14];
export const SCHOOL_END = 15;

export const PLAN_LABEL_ID: Record<string, string> = {
  "Full day outdoors": "Sepanjang hari di luar",
  "Outdoors until noon or later": "Di luar sampai siang ke atas",
  "Outdoors until late morning": "Di luar sampai menjelang siang",
  "Early morning only": "Pagi hari saja",
  "Indoors or light all day": "Indoor / ringan sepanjang hari",
};

export function flagOf(wbgt: number): string {
  if (wbgt < 27.8) return "Green";
  if (wbgt < 30.6) return "Yellow";
  if (wbgt < 33.4) return "Red";
  return "Black";
}

export function planSentence(plan: DailyPlan): string {
  const cut = plan.outdoor_until_hour;
  if (cut >= SCHOOL_END) return "PJOK intensitas penuh cocok sepanjang hari sekolah.";
  const reds = plan.red_black_hours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ");
  return `PJOK intensitas penuh hanya sebelum ${String(cut).padStart(2, "0")}:00. Slot ${reds} kategori Merah/Hitam: hindari, pindah ke sesi lebih sejuk atau indoor.`;
}

export function isSchoolDay(plan: DailyPlan): boolean {
  return plan.school_day !== false;
}

export function cutoffColor(cutoff: number): string {
  const t = Math.min(1, Math.max(0, (cutoff - 7) / 8));
  return `hsl(${Math.round(t * 120)} 55% 42%)`;
}

export function fmtHour(hour: number): string {
  return hour >= SCHOOL_END ? "sepanjang hari" : `${String(hour).padStart(2, "0")}:00`;
}
