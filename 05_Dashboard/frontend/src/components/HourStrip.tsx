import { FLAG_META, SCHOOL_HOURS } from "../lib/flags";
import type { DailyPlan, HourlyRow } from "../types";
import { CategoryIcon } from "./CategoryBadge";

interface Props {
  plan: DailyPlan | null;
  hourlyByHour: Map<number, HourlyRow>;
}

export function HourStrip({ plan, hourlyByHour }: Props) {
  if (!plan) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-3 font-bold">Jam sekolah per jam — 07:00–15:00</h3>
      <ol className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SCHOOL_HOURS.map((hour) => {
          const row = hourlyByHour.get(hour);
          const isRed = plan.red_black_hours.includes(hour);
          const label = row?.category_safety ?? (isRed ? plan.forecast_worst_category : null);
          const meta = label ? FLAG_META[label] : null;
          const bg = meta?.color ?? "#e2e8f0";
          const darkText = label === "Yellow" || !meta;
          return (
            <li
              key={hour}
              className="rounded-xl px-2 py-3 text-center text-white shadow-sm"
              style={{ backgroundColor: bg, color: darkText ? "#1f2937" : "#ffffff" }}
              aria-label={`${String(hour).padStart(2, "0")}:00 ${label ?? "tanpa data jam"}`}
            >
              <div className="text-sm font-extrabold">{String(hour).padStart(2, "0")}:00</div>
              <div className="my-1 flex justify-center">
                {label ? <CategoryIcon label={label} className="h-5 w-5" /> : <span className="text-xs font-bold">—</span>}
              </div>
              <div className="text-xs font-semibold">{row ? `${row.wbgt_safety_c.toFixed(1)} °C` : meta?.short ?? "tanpa data"}</div>
              {row && <div className="mt-0.5 text-[10px] leading-tight opacity-90">{meta?.short}</div>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-slate-500">
        Warna per slot = Safety-first. Slot Merah/Hitam sesuai daftar di kartu keputusan.
      </p>
    </section>
  );
}
