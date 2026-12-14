import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PLAN_LABEL_ID, cutoffColor, fmtHour, isSchoolDay } from "../lib/flags";
import type { AnyRecord, DailyPlan, Mode } from "../types";
import { CategoryBadge } from "./CategoryBadge";

interface Props {
  mode: Mode;
  weekDates: string[];
  plansByDate: Map<string, DailyPlan>;
  selectedDate: string;
  onPickDate: (date: string) => void;
  cutoffRecords: AnyRecord[];
  selectedRegionName: string;
}

function weekdayLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
}

export function WeekPlanner({ mode, weekDates, plansByDate, selectedDate, onPickDate, cutoffRecords, selectedRegionName }: Props) {
  const regionKey = cutoffRecords[0] ? Object.keys(cutoffRecords[0])[0] : "region_name";
  const monthKeys = cutoffRecords[0] ? Object.keys(cutoffRecords[0]).filter((key) => key !== regionKey) : [];
  const selectedRow = cutoffRecords.find((row) => String(row[regionKey]) === selectedRegionName);
  const monthBars = selectedRow
    ? monthKeys.map((month) => ({ month, cutoff: Number(selectedRow[month]) })).filter((d) => Number.isFinite(d.cutoff))
    : [];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="mb-1 font-bold">Minggu ini — {selectedRegionName}</h3>
        <p className="mb-3 text-xs text-slate-500">
          {mode === "archive"
            ? "Mode arsip: minggu yang memuat tanggal terpilih."
            : "Mode live: prakiraan diterbitkan malam sebelumnya, hari berikutnya belum diterbitkan."}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {weekDates.map((date) => {
            const plan = plansByDate.get(date);
            const selected = date === selectedDate;
            return (
              <button
                key={date}
                type="button"
                disabled={mode !== "archive" || !plan}
                onClick={() => onPickDate(date)}
                className={`rounded-xl border p-3 text-left shadow-sm transition ${selected ? "border-[#2F5DA8] ring-2 ring-[#2F5DA8]/30" : "border-slate-200"} ${plan ? "bg-white hover:border-slate-400" : "bg-slate-50 text-slate-400"}`}
                aria-pressed={selected}
              >
                <div className="text-xs font-semibold text-slate-500 capitalize">{weekdayLabel(date)}</div>
                {plan && isSchoolDay(plan) ? (
                  <>
                    <div className="mt-2"><CategoryBadge label={plan.forecast_worst_category} /></div>
                    <div className="mt-2 text-sm font-bold">{PLAN_LABEL_ID[plan.plan_label] ?? plan.plan_label}</div>
                    <div className="text-xs text-slate-600">aman s.d. {fmtHour(plan.outdoor_until_hour)}</div>
                    <div className="text-xs text-slate-500">Jam Merah: {plan.red_black_count} slot</div>
                  </>
                ) : plan ? (
                  <div className="mt-2 text-sm font-semibold">Hari non-sekolah</div>
                ) : (
                  <div className="mt-2 text-sm font-semibold">Belum diterbitkan</div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="mb-1 font-bold">Pola bulanan: median jam aman outdoor (2024–2025)</h3>
        <p className="mb-3 text-xs text-slate-500">
          Nilai = jam cut-off Safety-first pertama yang Merah/Hitam pada bulan itu (15 = tidak ada sepanjang hari sekolah).
        </p>

        <div className="hidden overflow-x-auto lg:block">
          <table className="min-w-full text-center text-xs">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left">Wilayah</th>
                {monthKeys.map((month) => <th key={month} className="px-2 py-1">{month}</th>)}
              </tr>
            </thead>
            <tbody>
              {cutoffRecords.map((row) => (
                <tr key={String(row[regionKey])} className={String(row[regionKey]) === selectedRegionName ? "font-bold outline outline-2 outline-[#2F5DA8]" : ""}>
                  <td className="px-2 py-1 text-left whitespace-nowrap">{String(row[regionKey])}</td>
                  {monthKeys.map((month) => {
                    const value = Number(row[month]);
                    return (
                      <td key={month} className="px-2 py-1 font-semibold text-white" style={{ backgroundColor: cutoffColor(value) }} title={`${row[regionKey]} ${month}: ${value}:00`}>
                        {value}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="h-64 lg:hidden">
          <div className="mb-2 text-sm font-semibold">{selectedRegionName} per bulan</div>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthBars} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis domain={[6, 15]} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value: number) => `${String(value).padStart(2, "0")}:00`} />
              <Bar dataKey="cutoff" name="Median cut-off" fill="#2F5DA8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
