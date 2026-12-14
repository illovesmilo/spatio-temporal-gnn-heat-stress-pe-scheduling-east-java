import { FLAG_META, SCHOOL_HOURS, hh } from "../lib/flags";
import type { DailyPlan, HourlyRow } from "../types";
import { CategoryIcon } from "./CategoryBadge";
import { Panel } from "./Panel";

interface Props {
  plan: DailyPlan | null;
  hourlyByHour: Map<number, HourlyRow>;
}

export function HourStrip({ plan, hourlyByHour }: Props) {
  if (!plan) return null;

  return (
    <Panel
      title="Jam per jam"
      note="07:00 sampai 15:00, warna mengikuti prakiraan dengan margin aman."
      tip="Hijau: olahraga biasa. Kuning: tambah jeda minum. Merah: kurangi intensitas atau geser jam. Hitam: pindah ke dalam ruangan."
    >
      {/* key on date+region replays the pop-in when the selection changes */}
      <ol key={`${plan.target_date}-${plan.region_id}`} className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {SCHOOL_HOURS.map((hour, i) => {
          const row = hourlyByHour.get(hour);
          const label = row?.category_safety ?? (plan.red_black_hours.includes(hour) ? plan.forecast_worst_category : null);
          const meta = label ? FLAG_META[label] : null;
          const darkText = label === "Yellow" || !meta;
          return (
            <li
              key={hour}
              className={`animate-pop rounded-xl px-2 py-2.5 text-center transition-transform hover:-translate-y-0.5 ${label === "Black" ? "ring-1 ring-white/15 ring-inset" : ""}`}
              style={{ "--i": i, backgroundColor: meta?.color ?? "#e2e8f0", color: darkText ? "#1f2937" : "#ffffff" } as React.CSSProperties}
              aria-label={`${hh(hour)} ${meta?.name ?? "tanpa data"}`}
              title={meta ? `${meta.name}: ${meta.guideline}` : undefined}
            >
              <div className="font-mono-num text-xs font-semibold opacity-85">{hh(hour)}</div>
              <div className="my-1.5 flex justify-center">
                {label ? <CategoryIcon label={label} className="h-5 w-5" /> : <span className="text-xs">–</span>}
              </div>
              <div className="font-mono-num text-sm font-bold">{row ? `${row.wbgt_safety_c.toFixed(1)}°` : "–"}</div>
              <div className="mt-0.5 truncate text-[10px] leading-tight font-medium opacity-90">{meta?.short ?? "tanpa data"}</div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
