import { ChevronLeft, ChevronRight } from "lucide-react";
import { useText } from "../i18n";
import { controlText } from "../i18n/app";
import type { Mode } from "../types";
import { PANEL_CLASS } from "./Panel";

export interface RegionOption {
  region_id: string;
  region_name: string;
}

interface Props {
  mode: Mode;
  onMode: (mode: Mode) => void;
  date: string;
  onDate: (date: string) => void;
  dates: string[];
  regionId: string;
  onRegion: (id: string) => void;
  regions: RegionOption[];
  showRegion?: boolean;
}

const FIELD =
  "h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 transition-colors hover:border-slate-300 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600";
const LABEL = "mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400";

export function ControlBar({ mode, onMode, date, onDate, dates, regionId, onRegion, regions, showRegion = true }: Props) {
  const s = useText(controlText);

  const idx = dates.indexOf(date);
  const step = (delta: number) => {
    const next = dates[idx + delta];
    if (next) onDate(next);
  };

  return (
    <div className={`${PANEL_CLASS} flex flex-wrap items-end gap-3 p-3`}>
      <div>
        <span className={LABEL}>{s.data}</span>
        <div className="inline-flex h-9 rounded-lg bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label={s.sourceAria}>
          {(["archive", "live"] as Mode[]).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => onMode(value)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 text-sm font-semibold transition-all ${
                mode === value
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {value === "live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" />}
              {s.modes[value]}
            </button>
          ))}
        </div>
      </div>

      <div className={showRegion ? "" : "flex-1"}>
        <span className={LABEL}>{s.date}</span>
        {mode === "archive" ? (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => step(-1)} disabled={idx <= 0} className={`${FIELD} px-2 disabled:opacity-40`} aria-label={s.prevDay}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={date}
              min={dates[0]}
              max={dates[dates.length - 1]}
              onChange={(event) => onDate(event.target.value)}
              className={`${FIELD} font-mono-num [color-scheme:light] dark:[color-scheme:dark]`}
              aria-label={s.date}
            />
            <button
              type="button"
              onClick={() => step(1)}
              disabled={idx < 0 || idx >= dates.length - 1}
              className={`${FIELD} px-2 disabled:opacity-40`}
              aria-label={s.nextDay}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : dates.length > 1 ? (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => step(-1)} disabled={idx <= 0} className={`${FIELD} px-2 disabled:opacity-40`} aria-label={s.prevDay}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              value={date}
              onChange={(event) => onDate(event.target.value)}
              className={`${FIELD} font-mono-num`}
              aria-label={s.liveDateAria}
            >
              {dates.slice().reverse().map((d, i) => (
                <option key={d} value={d}>
                  {i === 0 ? s.latestOption(d) : d}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => step(1)}
              disabled={idx < 0 || idx >= dates.length - 1}
              className={`${FIELD} px-2 disabled:opacity-40`}
              aria-label={s.nextDay}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className={`${FIELD} font-mono-num flex items-center text-slate-600 dark:text-slate-300`}>{dates[0] ?? s.notIssued}</div>
        )}
      </div>

      {showRegion && (
        <label className="min-w-48 flex-1">
          <span className={LABEL}>{s.region}</span>
          <select value={regionId} onChange={(event) => onRegion(event.target.value)} className={`${FIELD} w-full`}>
            {regions.map((region) => (
              <option key={region.region_id} value={region.region_id}>
                {region.region_name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
