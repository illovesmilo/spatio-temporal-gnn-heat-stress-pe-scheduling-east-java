import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { FLAG_META, FLAG_ORDER, cutoffColor, flagMeta, flagOf, fmtDate, fmtHour } from "../lib/flags";
import type { DailyPlan, Mode } from "../types";
import { CategoryBadge } from "./CategoryBadge";
import { JatimMap, type MapValue } from "./JatimMap";
import { PANEL_CLASS, Panel } from "./Panel";

type MapLayer = "worst" | "wbgt" | "jammerah" | "cutoff";

const wbgtColor = (value: number) => {
  const t = Math.min(1, Math.max(0, (value - 24) / 14));
  return `hsl(${Math.round(48 * (1 - t))} 85% ${Math.round(58 - 22 * t)}%)`;
};
const redCountColor = (count: number) => `hsl(${Math.round(((8 - count) / 8) * 120)} 70% 45%)`;

const LAYERS: { id: MapLayer; label: string; legend: { from: string; to: string; stops: string[] } | null }[] = [
  { id: "worst", label: "Kategori", legend: null },
  { id: "wbgt", label: "Puncak WBGT", legend: { from: "24 °C", to: "38 °C", stops: [24, 28, 31, 34, 38].map(wbgtColor) } },
  { id: "jammerah", label: "Jumlah jam merah", legend: { from: "0 jam", to: "8 jam", stops: [0, 2, 4, 6, 8].map(redCountColor) } },
  { id: "cutoff", label: "Batas lapangan", legend: { from: "07:00", to: "seharian", stops: [7, 9, 11, 13, 15].map(cutoffColor) } },
];

function mapValue(plan: DailyPlan, layer: MapLayer): MapValue {
  const name = `<strong>${plan.region_name}</strong><br/>`;
  if (layer === "wbgt") {
    const value = plan.forecast_max_wbgt_safety_c;
    return { color: wbgtColor(value), label: `${name}Puncak ${value.toFixed(1)} °C (${flagMeta(flagOf(value)).name})` };
  }
  if (layer === "jammerah") {
    return { color: redCountColor(plan.red_black_count), label: `${name}${plan.red_black_count} jam merah` };
  }
  if (layer === "cutoff") {
    return { color: cutoffColor(plan.outdoor_until_hour), label: `${name}Lapangan aman sampai ${fmtHour(plan.outdoor_until_hour)}` };
  }
  const meta = flagMeta(plan.forecast_worst_category);
  return { color: meta.color, label: `${name}${meta.name}, puncak ${plan.forecast_max_wbgt_safety_c.toFixed(1)} °C` };
}

interface Props {
  mode: Mode;
  date: string;
  plans: DailyPlan[];
  archiveDates: string[];
  onDate: (date: string) => void;
  regionId: string;
  onRegion: (id: string) => void;
}

export function MapView({ mode, date, plans, archiveDates, onDate, regionId, onRegion }: Props) {
  const [layer, setLayer] = useState<MapLayer>("worst");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || mode !== "archive" || !archiveDates.length) return;
    const timer = window.setInterval(() => {
      const idx = archiveDates.indexOf(date);
      onDate(archiveDates[(idx + 1) % archiveDates.length]);
    }, 650);
    return () => window.clearInterval(timer);
  }, [playing, mode, archiveDates, date, onDate]);

  const values = useMemo(() => new Map(plans.map((plan) => [plan.region_id, mapValue(plan, layer)])), [plans, layer]);

  const counts = useMemo(() => {
    const tally: Record<string, number> = {};
    for (const plan of plans) tally[plan.forecast_worst_category] = (tally[plan.forecast_worst_category] ?? 0) + 1;
    return tally;
  }, [plans]);

  const hottest = useMemo(
    () => plans.slice().sort((a, b) => b.forecast_max_wbgt_safety_c - a.forecast_max_wbgt_safety_c).slice(0, 6),
    [plans],
  );

  const selected = plans.find((plan) => plan.region_id === regionId);
  const activeLegend = LAYERS.find((item) => item.id === layer)?.legend;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
      <section className={`${PANEL_CLASS} p-3`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="Layer peta">
            {LAYERS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={layer === item.id}
                onClick={() => setLayer(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  layer === item.id
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {mode === "archive" && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-pressed={playing}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                playing
                  ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
              {playing ? "Jeda" : "Putar 2024-2025"}
            </button>
          )}
        </div>

        <div className="relative">
          <JatimMap values={values} selectedId={regionId} onSelect={onRegion} heightClass="h-[400px] sm:h-[520px]" />
          <div className="pointer-events-none absolute top-3 right-3 z-[500] rounded-lg bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur dark:bg-slate-900/85 dark:text-slate-100">
            <span className="font-mono-num">{fmtDate(date)}</span>
          </div>
          <div className="absolute bottom-3 left-3 z-[500] rounded-lg bg-white/90 px-3 py-2 text-[11px] text-slate-700 shadow-sm backdrop-blur dark:bg-slate-900/85 dark:text-slate-200">
            {activeLegend ? (
              <div className="w-44">
                <div className="h-2 rounded-full" style={{ background: `linear-gradient(90deg, ${activeLegend.stops.join(", ")})` }} />
                <div className="mt-1 flex justify-between font-medium">
                  <span>{activeLegend.from}</span>
                  <span>{activeLegend.to}</span>
                </div>
              </div>
            ) : (
              <div className="flex gap-2.5">
                {FLAG_ORDER.map((label) => (
                  <span key={label} className="inline-flex items-center gap-1 font-medium">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: FLAG_META[label].color }} />
                    {FLAG_META[label].name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        <Panel title={`${plans.length} wilayah hari ini`} tip="Kategori terburuk di jam sekolah untuk tiap kab/kota.">
          <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            {FLAG_ORDER.map((label) =>
              counts[label] ? (
                <div
                  key={label}
                  className="h-full transition-[width] duration-500"
                  style={{ width: `${(counts[label] / plans.length) * 100}%`, backgroundColor: FLAG_META[label].color }}
                />
              ) : null,
            )}
          </div>
          <dl className="mt-3 grid grid-cols-4 gap-1 text-center">
            {FLAG_ORDER.map((label) => (
              <div key={label}>
                <dd className="font-mono-num text-lg font-bold text-slate-900 dark:text-slate-100">{counts[label] ?? 0}</dd>
                <dt className="text-[11px] text-slate-500 dark:text-slate-400">{FLAG_META[label].name}</dt>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Paling panas" note="Klik untuk memilih wilayah.">
          <ol className="space-y-1">
            {hottest.map((plan, i) => (
              <li key={plan.region_id}>
                <button
                  type="button"
                  onClick={() => onRegion(plan.region_id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                    plan.region_id === regionId ? "bg-sky-50 dark:bg-sky-950/40" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <span className="font-mono-num w-4 text-xs text-slate-400">{i + 1}</span>
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: flagMeta(plan.forecast_worst_category).color }} />
                  <span className="flex-1 truncate font-medium text-slate-800 dark:text-slate-200">{plan.region_name}</span>
                  <span className="font-mono-num text-xs font-semibold text-slate-600 dark:text-slate-300">{plan.forecast_max_wbgt_safety_c.toFixed(1)}°</span>
                </button>
              </li>
            ))}
          </ol>
        </Panel>

        {selected && (
          <Panel title={selected.region_name} className="p-4">
            <CategoryBadge label={selected.forecast_worst_category} />
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Lapangan aman sampai <strong className="text-slate-900 dark:text-slate-100">{fmtHour(selected.outdoor_until_hour)}</strong>,{" "}
              {selected.red_black_count} jam merah.
            </p>
          </Panel>
        )}
      </div>
    </div>
  );
}
