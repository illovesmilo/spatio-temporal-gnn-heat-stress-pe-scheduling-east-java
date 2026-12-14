import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ControlBar } from "./components/ControlBar";
import { HasilUji } from "./components/HasilUji";
import { Hero } from "./components/Hero";
import { HourStrip } from "./components/HourStrip";
import { JatimMap, type MapValue } from "./components/JatimMap";
import { Metodologi } from "./components/Metodologi";
import { Tabs, type TabId } from "./components/Tabs";
import { WbgtChart } from "./components/WbgtChart";
import { WeekPlanner } from "./components/WeekPlanner";
import { fetchArchiveDaily, fetchKpi, fetchLiveDaily, fetchMethodology, hourlyForMode } from "./data";
import { FLAG_META, cutoffColor, flagOf } from "./lib/flags";
import type { DailyPlan, Mode } from "./types";

type MapLayer = "worst" | "wbgt" | "jammerah" | "cutoff";

const LAYERS: { id: MapLayer; label: string }[] = [
  { id: "worst", label: "Kategori terburuk" },
  { id: "wbgt", label: "WBGT maks" },
  { id: "jammerah", label: "Jam Merah" },
  { id: "cutoff", label: "Cut-off outdoor" },
];

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function weekDatesOf(dateStr: string): string[] {
  const date = new Date(`${dateStr}T00:00:00`);
  const mondayOffset = (date.getDay() + 6) % 7;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset);
  return Array.from({ length: 5 }, (_, i) => isoDate(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
}

function mapValue(plan: DailyPlan, layer: MapLayer): MapValue {
  if (layer === "wbgt") {
    const value = plan.forecast_max_wbgt_safety_c;
    const t = Math.min(1, Math.max(0, (value - 24) / 14));
    return {
      color: `hsl(${Math.round(48 * (1 - t))} 85% ${Math.round(58 - 22 * t)}%)`,
      label: `${plan.region_name}: maks ${value.toFixed(1)} °C (${flagOf(value)})`,
    };
  }
  if (layer === "jammerah") {
    const count = plan.red_black_count;
    return {
      color: `hsl(${Math.round(((8 - count) / 8) * 120)} 70% 45%)`,
      label: `${plan.region_name}: ${count} slot Merah/Hitam`,
    };
  }
  if (layer === "cutoff") {
    return {
      color: cutoffColor(plan.outdoor_until_hour),
      label: `${plan.region_name}: outdoor penuh sebelum ${String(plan.outdoor_until_hour).padStart(2, "0")}:00`,
    };
  }
  const meta = FLAG_META[plan.forecast_worst_category] ?? FLAG_META.Green;
  return { color: meta.color, label: `${plan.region_name}: ${plan.forecast_worst_category} (maks ${plan.forecast_max_wbgt_safety_c.toFixed(1)} °C)` };
}

export default function App() {
  const [mode, setMode] = useState<Mode>("archive");
  const [date, setDate] = useState("2024-02-16");
  const [regionId, setRegionId] = useState("3578");
  const [tab, setTab] = useState<TabId>("hari-ini");
  const [layer, setLayer] = useState<MapLayer>("worst");

  const archiveDaily = useQuery({ queryKey: ["daily"], queryFn: fetchArchiveDaily });
  const liveDaily = useQuery({ queryKey: ["live"], queryFn: fetchLiveDaily, enabled: mode === "live" });
  const kpi = useQuery({ queryKey: ["kpi"], queryFn: fetchKpi, enabled: tab === "hasil" || tab === "metodologi" });
  const methodology = useQuery({
    queryKey: ["methodology"],
    queryFn: fetchMethodology,
    enabled: tab === "metodologi" || tab === "mingguan",
  });

  const currentDate = mode === "live" ? (liveDaily.data?.targetDate ?? date) : date;

  const regions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const row of archiveDaily.data ?? []) {
      if (!seen.has(row.region_id)) seen.set(row.region_id, row.region_name);
    }
    return [...seen.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, region_name]) => ({ region_id: id, region_name }));
  }, [archiveDaily.data]);

  const dailyForDate = useMemo<DailyPlan[]>(() => {
    if (mode === "live") return liveDaily.data?.plans ?? [];
    return (archiveDaily.data ?? []).filter((row) => row.target_date === currentDate);
  }, [mode, liveDaily.data, archiveDaily.data, currentDate]);

  const selectedPlan = dailyForDate.find((row) => row.region_id === regionId) ?? null;
  const selectedRegionName = regions.find((r) => r.region_id === regionId)?.region_name ?? selectedPlan?.region_name ?? "";

  const hourly = useQuery({
    queryKey: ["hourly", mode, currentDate],
    queryFn: () => hourlyForMode(mode, currentDate),
    enabled: Boolean(currentDate) && tab === "hari-ini",
  });
  const selectedHourly = useMemo(
    () => (hourly.data ?? []).filter((row) => row.region_id === regionId),
    [hourly.data, regionId],
  );
  const hourlyByHour = useMemo(() => new Map(selectedHourly.map((row) => [row.hour, row])), [selectedHourly]);

  const mapValues = useMemo(() => {
    const values = new Map<string, MapValue>();
    for (const plan of dailyForDate) values.set(plan.region_id, mapValue(plan, layer));
    return values;
  }, [dailyForDate, layer]);

  const plansByDate = useMemo(() => {
    const source = mode === "live" ? (liveDaily.data?.plans ?? []) : (archiveDaily.data ?? []);
    const map = new Map<string, DailyPlan>();
    for (const row of source) {
      if (row.region_id === regionId) map.set(row.target_date, row);
    }
    return map;
  }, [mode, liveDaily.data, archiveDaily.data, regionId]);

  const stale = useMemo(() => {
    if (mode !== "live" || !liveDaily.data?.issuedAt) return false;
    return Date.now() - new Date(liveDaily.data.issuedAt).getTime() > 36 * 3600 * 1000;
  }, [mode, liveDaily.data]);

  const loading = archiveDaily.isLoading || (mode === "live" && liveDaily.isLoading);

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
      <header className="mb-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">Jam Merah PJOK</h1>
        <p className="text-sm text-slate-600">
          Prakiraan cuaca panas (WBGT) per jam untuk jadwal PJOK di 38 kab/kota Jawa Timur — seperti prakiraan cuaca, tapi untuk pelajaran olahraga.
        </p>
      </header>

      <div className="sticky top-0 z-40 space-y-2 bg-[#f8fafc]/95 pb-2 backdrop-blur">
        <ControlBar
          mode={mode}
          onMode={setMode}
          date={date}
          onDate={setDate}
          regionId={regionId}
          onRegion={setRegionId}
          regions={regions}
          liveDateLabel={liveDaily.data?.targetDate ?? null}
        />
        <Tabs active={tab} onChange={setTab} />
      </div>

      <div className="mb-4 space-y-2">
        {mode === "archive" && (
          <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-900">
            Mode Arsip — hindcast hasil uji 2024–2025 (forecast diterbitkan 23:00 malam sebelumnya), bukan prakiraan live.
          </p>
        )}
        {mode === "live" && (
          <p className={`rounded-lg border px-3 py-2 text-xs ${stale ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-100 bg-emerald-50 text-emerald-900"}`}>
            {liveDaily.data?.source === "none"
              ? "Belum ada prakiraan live. Workflow nightly belum berjalan atau belum ada snapshot — lihat tab Hasil Uji untuk mode arsip."
              : `Mode Live · sumber: ${liveDaily.data?.source} · diterbitkan ${liveDaily.data?.issuedAt?.replace("T", " ")} · input ${liveDaily.data?.inputSource}`}
            {stale && " · Prakiraan terakhir mungkin kedaluwarsa (>36 jam)."}
          </p>
        )}
      </div>

      {loading && <p className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-500 shadow-sm">Memuat data…</p>}
      {archiveDaily.isError && (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">Data arsip gagal dimuat. Jalankan prep (`tools/prepare_archive.py`) lalu muat ulang.</p>
      )}

      {!loading && tab === "hari-ini" && (
        <main className="space-y-4">
          <Hero plan={selectedPlan} />
          <HourStrip plan={selectedPlan} hourlyByHour={hourlyByHour} />
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <WbgtChart rows={selectedHourly} showObserved={mode === "archive"} />
            </div>
            <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-2">
              <h3 className="mb-2 px-1 font-bold">Kategori terburuk hari ini — {currentDate}</h3>
              <JatimMap values={mapValues} selectedId={regionId} onSelect={setRegionId} heightClass="h-[300px]" />
              <p className="mt-2 px-1 text-xs text-slate-500">Klik wilayah untuk memilih. Daftar wilayah di atas selalu tersedia sebagai alternatif.</p>
            </section>
          </div>
        </main>
      )}

      {tab === "peta" && (
        <main className="space-y-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Layer peta">
            {LAYERS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={layer === item.id}
                onClick={() => setLayer(item.id)}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${layer === item.id ? "border-[#2F5DA8] bg-white text-slate-900 shadow-sm" : "border-slate-200 bg-white/70 text-slate-600"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <JatimMap values={mapValues} selectedId={regionId} onSelect={setRegionId} heightClass="h-[540px]" />
          </section>
          {selectedPlan && (
            <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
              <strong>{selectedPlan.region_name}</strong> · {currentDate}: {mapValue(selectedPlan, layer).label} ·
              outdoor penuh s.d. {String(selectedPlan.outdoor_until_hour).padStart(2, "0")}:00 ({selectedPlan.plan_label})
            </p>
          )}
        </main>
      )}

      {tab === "mingguan" && (
        <main>
          <WeekPlanner
            mode={mode}
            weekDates={weekDatesOf(currentDate)}
            plansByDate={plansByDate}
            selectedDate={currentDate}
            onPickDate={setDate}
            cutoffRecords={methodology.data?.cutoff_by_region_month ?? []}
            selectedRegionName={selectedRegionName}
          />
        </main>
      )}

      {tab === "hasil" && (
        <main>
          {kpi.data ? <HasilUji kpi={kpi.data} /> : <p className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-500 shadow-sm">Memuat hasil uji…</p>}
        </main>
      )}

      {tab === "metodologi" && (
        <main>
          {methodology.data && kpi.data ? (
            <Metodologi methodology={methodology.data} kpi={kpi.data} />
          ) : (
            <p className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-500 shadow-sm">Memuat metodologi…</p>
          )}
        </main>
      )}

      <footer className="mt-6 border-t border-slate-200 pt-3 text-xs text-slate-500">
        Jam Merah PJOK · ST-GNN WBGT Jawa Timur (GSD) · Keputusan memakai Safety-first (Balanced + 1,05 °C) ·
        WBGT adalah estimasi Liljegren, bukan pengukuran · Hari libur tidak dikeluarkan dari data.
      </footer>
    </div>
  );
}
