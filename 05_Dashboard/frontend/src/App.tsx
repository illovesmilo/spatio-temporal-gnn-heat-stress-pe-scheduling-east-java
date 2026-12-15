import { useQuery } from "@tanstack/react-query";
import { Thermometer } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ControlBar } from "./components/ControlBar";
import { GraphExplorer } from "./components/GraphExplorer";
import { HasilUji } from "./components/HasilUji";
import { Hero } from "./components/Hero";
import { HourStrip } from "./components/HourStrip";
import { LangToggle } from "./components/LangToggle";
import { MapView } from "./components/MapView";
import { Metodologi } from "./components/Metodologi";
import { Panel, usePanelSpotlight } from "./components/Panel";
import { StartupSplash } from "./components/StartupSplash";
import { Tabs, type TabId } from "./components/Tabs";
import { ThemeToggle } from "./components/ThemeToggle";
import { WbgtChart } from "./components/WbgtChart";
import { WeatherBackdrop } from "./components/WeatherBackdrop";
import { WeekPlanner } from "./components/WeekPlanner";
import { fetchArchiveDaily, fetchKpi, fetchLiveDaily, fetchMethodology, hourlyForMode } from "./data";
import { useText } from "./i18n";
import { appText } from "./i18n/app";
import { useFlags } from "./lib/flags";
import { skyIdOf } from "./lib/sky";
import type { DailyPlan, Mode } from "./types";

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

function Skeleton() {
  const s = useText(appText);

  return (
    <div className="space-y-4" aria-busy="true" aria-label={s.loading}>
      <Panel className="p-6">
        <div className="skeleton h-4 w-48 rounded" />
        <div className="skeleton mt-4 h-7 w-3/4 rounded-lg" />
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="skeleton h-16 rounded-xl" />
          ))}
        </div>
      </Panel>
      <Panel>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="skeleton h-24 rounded-xl" />
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function App() {
  const s = useText(appText);
  const flags = useFlags();
  const [mode, setMode] = useState<Mode>("archive");
  const [date, setDate] = useState("2024-02-16");
  const [liveDate, setLiveDate] = useState<string | null>(null);
  const [regionId, setRegionId] = useState("3578");
  const [tab, setTab] = useState<TabId>("hari-ini");

  const archiveDaily = useQuery({ queryKey: ["daily"], queryFn: fetchArchiveDaily });
  const liveDaily = useQuery({ queryKey: ["live"], queryFn: fetchLiveDaily, enabled: mode === "live" });
  const kpi = useQuery({ queryKey: ["kpi"], queryFn: fetchKpi, enabled: tab === "hasil" || tab === "metodologi" });
  const methodology = useQuery({ queryKey: ["methodology"], queryFn: fetchMethodology });

  const liveDates = useMemo(() => [...new Set((liveDaily.data?.plans ?? []).map((row) => row.target_date))].sort(), [liveDaily.data]);
  const currentDate =
    mode === "live" ? (liveDate && liveDates.includes(liveDate) ? liveDate : (liveDaily.data?.targetDate ?? date)) : date;

  const regions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const row of archiveDaily.data ?? []) {
      if (!seen.has(row.region_id)) seen.set(row.region_id, row.region_name);
    }
    return [...seen.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, region_name]) => ({ region_id: id, region_name }));
  }, [archiveDaily.data]);

  const archiveDates = useMemo(() => [...new Set((archiveDaily.data ?? []).map((row) => row.target_date))].sort(), [archiveDaily.data]);
  const activeDates = mode === "live" ? liveDates : archiveDates;
  const setActiveDate = mode === "live" ? setLiveDate : setDate;

  const sourcePlans = mode === "live" ? (liveDaily.data?.plans ?? []) : (archiveDaily.data ?? []);

  const dailyForDate = useMemo<DailyPlan[]>(
    () => sourcePlans.filter((row) => row.target_date === currentDate),
    [sourcePlans, currentDate],
  );

  const plansByDate = useMemo(
    () => new Map(sourcePlans.filter((row) => row.region_id === regionId).map((row) => [row.target_date, row])),
    [sourcePlans, regionId],
  );

  const selectedPlan = dailyForDate.find((row) => row.region_id === regionId) ?? null;
  const selectedRegionName = regions.find((r) => r.region_id === regionId)?.region_name ?? selectedPlan?.region_name ?? "";

  const hourly = useQuery({
    queryKey: ["hourly", mode, currentDate],
    queryFn: () => hourlyForMode(mode, currentDate),
    enabled: Boolean(currentDate) && (tab === "hari-ini" || tab === "graf"),
  });
  const selectedHourly = useMemo(() => (hourly.data ?? []).filter((row) => row.region_id === regionId), [hourly.data, regionId]);
  const hourlyByHour = useMemo(() => new Map(selectedHourly.map((row) => [row.hour, row])), [selectedHourly]);

  const stale = mode === "live" && liveDaily.data?.issuedAt != null && Date.now() - new Date(liveDaily.data.issuedAt).getTime() > 36 * 3600 * 1000;
  const loading = archiveDaily.isLoading || (mode === "live" && liveDaily.isLoading);
  const usesControls = tab === "hari-ini" || tab === "peta" || tab === "mingguan";
  const sky = skyIdOf(selectedPlan?.forecast_worst_category);
  const endBoot = useCallback(() => document.documentElement.classList.remove("booting"), []);
  usePanelSpotlight();

  const statusText = (() => {
    if (mode === "archive") return s.archiveStatus;
    if (liveDaily.data?.source === "none") return s.liveMissing;
    const issued = liveDaily.data?.issuedAt?.replace("T", " ").slice(0, 16);
    return `${s.liveIssued(issued ?? "-", liveDaily.data?.inputSource ?? "-")}${stale ? s.stale : ""}`;
  })();

  return (
    <>
      <StartupSplash ready={!loading} onDone={endBoot} />
      <WeatherBackdrop sky={sky} />

      <div className="mx-auto max-w-6xl px-3 py-5 sm:px-6 sm:py-7">
        <header className="intro mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-red-600 text-white shadow-sm">
              <Thermometer className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="sky-ink text-xl leading-tight font-extrabold tracking-tight sm:text-2xl">Jam Merah PJOK</h1>
              <p className="sky-ink-muted text-xs sm:text-sm">{s.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectedPlan && (
              <div className="sky-chip hidden items-center gap-2 rounded-xl px-3 py-1.5 md:flex">
                <span className="sky-ink font-mono-num text-lg font-semibold">{selectedPlan.forecast_max_wbgt_safety_c.toFixed(0)}°</span>
                <span className="leading-tight">
                  <span className="sky-ink block text-xs font-bold">{flags.mood(sky)}</span>
                  <span className="sky-ink-muted block text-[11px]">{selectedPlan.region_name}</span>
                </span>
              </div>
            )}
            <LangToggle />
            <ThemeToggle />
          </div>
        </header>

        <div className="intro z-40 -mx-3 space-y-2 px-3 pt-2 pb-3 sm:-mx-6 sm:px-6">
          <Tabs active={tab} onChange={setTab} />
          {usesControls && (
            <ControlBar
              mode={mode}
              onMode={setMode}
              date={currentDate}
              onDate={setActiveDate}
              dates={activeDates}
              regionId={regionId}
              onRegion={setRegionId}
              regions={regions}
              showRegion={tab !== "peta"}
            />
          )}
        </div>

        {usesControls && (
          <p className={`intro mb-4 flex items-start gap-2 px-1 text-xs font-medium ${stale ? "text-amber-700 dark:text-amber-300" : "sky-ink-muted"}`}>
            <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${mode === "live" && !stale ? "bg-emerald-500" : stale ? "bg-amber-500" : "bg-slate-400"}`} />
            {statusText}
          </p>
        )}

        {archiveDaily.isError && (
          <Panel className="border-red-200 p-5 text-sm text-red-800 dark:border-red-900/60 dark:text-red-200">
            {s.archiveErrorBefore}
            <code>tools/prepare_archive.py</code>
            {s.archiveErrorAfter}
          </Panel>
        )}

        {loading && usesControls && <Skeleton />}

        {!loading && tab === "hari-ini" && (
          <main key="hari-ini" className="stagger space-y-4">
            <Hero plan={selectedPlan} />
            <HourStrip plan={selectedPlan} hourlyByHour={hourlyByHour} />
            <WbgtChart rows={selectedHourly} showObserved={mode === "archive"} />
          </main>
        )}

        {!loading && tab === "peta" && (
          <main key="peta" className="stagger">
            <MapView
              mode={mode}
              date={currentDate}
              plans={dailyForDate}
              archiveDates={activeDates}
              onDate={setActiveDate}
              regionId={regionId}
              onRegion={setRegionId}
            />
          </main>
        )}

        {!loading && tab === "mingguan" && (
          <main key="mingguan" className="stagger">
            <WeekPlanner
              mode={mode}
              weekDates={weekDatesOf(currentDate)}
              plansByDate={plansByDate}
              selectedDate={currentDate}
              onPickDate={setActiveDate}
              cutoffRecords={methodology.data?.cutoff_by_region_month ?? []}
              selectedRegionName={selectedRegionName}
            />
          </main>
        )}

        {tab === "hasil" && (
          <main key="hasil" className="stagger">
            {kpi.data ? <HasilUji kpi={kpi.data} /> : <Skeleton />}
          </main>
        )}

        {tab === "graf" && (
          <main key="graf" className="stagger">
            <GraphExplorer
              date={currentDate}
              dates={activeDates}
              onDate={setActiveDate}
              plans={dailyForDate}
              hourlyRows={hourly.data ?? []}
              selectedRegionId={regionId}
              onSelectRegion={setRegionId}
            />
          </main>
        )}

        {tab === "metodologi" && (
          <main key="metodologi" className="stagger">
            {methodology.data && kpi.data ? <Metodologi methodology={methodology.data} kpi={kpi.data} /> : <Skeleton />}
          </main>
        )}

        <footer className="sky-ink-muted mt-10 flex flex-col gap-1 border-t border-black/10 pt-4 text-xs sm:flex-row sm:justify-between dark:border-white/10">
          <span>{s.footerModel}</span>
          <span>{s.footerWbgt}</span>
        </footer>
      </div>
    </>
  );
}
