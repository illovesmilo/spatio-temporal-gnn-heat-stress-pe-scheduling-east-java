import type { Mode } from "../types";

export interface RegionOption {
  region_id: string;
  region_name: string;
}

interface Props {
  mode: Mode;
  onMode: (mode: Mode) => void;
  date: string;
  onDate: (date: string) => void;
  regionId: string;
  onRegion: (id: string) => void;
  regions: RegionOption[];
  liveDateLabel: string | null;
}

export function ControlBar({ mode, onMode, date, onDate, regionId, onRegion, regions, liveDateLabel }: Props) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <div>
        <div className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Mode data</div>
        <div className="inline-flex rounded-full border border-slate-200 p-0.5" role="tablist" aria-label="Mode data">
          {([["archive", "Arsip 2024–2025"], ["live", "Besok — Live"]] as [Mode, string][]).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={mode === value}
              onClick={() => onMode(value)}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${mode === value ? "bg-slate-800 text-white" : "text-slate-600 hover:bg-slate-100"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Tanggal</div>
        {mode === "archive" ? (
          <input
            type="date"
            value={date}
            min="2024-01-01"
            max="2025-12-31"
            onChange={(event) => onDate(event.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium"
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
            {liveDateLabel ?? "Belum diterbitkan"}
          </div>
        )}
      </div>

      <div className="min-w-52 flex-1">
        <div className="mb-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Wilayah</div>
        <select
          value={regionId}
          onChange={(event) => onRegion(event.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
          aria-label="Wilayah"
        >
          {regions.map((region) => (
            <option key={region.region_id} value={region.region_id}>
              {region.region_name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
