import type { DailyPlan } from "../types";

export interface FlagMeta {
  name: string;
  color: string;
  range: string;
  guideline: string;
  short: string;
}

export const FLAG_META: Record<string, FlagMeta> = {
  Green: { name: "Hijau", color: "#2E8B57", range: "< 27,8 °C", guideline: "Olahraga seperti biasa", short: "Normal" },
  Yellow: { name: "Kuning", color: "#E6B800", range: "27,8 – 30,6 °C", guideline: "Tambah jeda minum dan berteduh", short: "Jeda minum" },
  Red: { name: "Merah", color: "#C0392B", range: "30,6 – 33,4 °C", guideline: "Sesi lebih pendek dan ringan, atau geser jamnya", short: "Kurangi intensitas" },
  Black: { name: "Hitam", color: "#262626", range: "≥ 33,4 °C", guideline: "Pindah ke dalam ruangan atau jadwal ulang", short: "Pindah indoor" },
};

export const FLAG_ORDER = ["Green", "Yellow", "Red", "Black"];
export const SCHOOL_HOURS = [7, 8, 9, 10, 11, 12, 13, 14];
export const SCHOOL_END = 15;

export const PLAN_LABEL_ID: Record<string, string> = {
  "Full day outdoors": "Bisa di luar seharian",
  "Outdoors until noon or later": "Di luar sampai siang",
  "Outdoors until late morning": "Di luar sampai jam 10-an",
  "Early morning only": "Pagi saja",
  "Indoors or light all day": "Indoor atau ringan seharian",
};

export const flagMeta = (label?: string): FlagMeta => FLAG_META[label ?? ""] ?? FLAG_META.Green;

export const hh = (hour: number) => `${String(hour).padStart(2, "0")}:00`;

export function fmtDate(date: string, withYear = true): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  });
}

export function flagOf(wbgt: number): string {
  if (wbgt < 27.8) return "Green";
  if (wbgt < 30.6) return "Yellow";
  if (wbgt < 33.4) return "Red";
  return "Black";
}

export function planSentence(plan: DailyPlan): string {
  const cut = plan.outdoor_until_hour;
  if (cut >= SCHOOL_END) return "Aman olahraga di lapangan sepanjang jam sekolah.";
  if (cut <= 7) return "Terlalu panas untuk olahraga di luar. Pindahkan semua sesi PJOK ke dalam ruangan.";
  return `Olahraga di lapangan hanya sampai ${hh(cut)}. Lewat dari itu, pindah ke dalam atau pilih aktivitas ringan.`;
}

export function isSchoolDay(plan: DailyPlan): boolean {
  return plan.school_day !== false;
}

export function cutoffColor(cutoff: number): string {
  const t = Math.min(1, Math.max(0, (cutoff - 7) / 8));
  return `hsl(${Math.round(t * 120)} 55% 42%)`;
}

export function fmtHour(hour: number): string {
  return hour >= SCHOOL_END ? "sepanjang hari" : hh(hour);
}
