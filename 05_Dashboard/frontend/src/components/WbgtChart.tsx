import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyRow } from "../types";

interface Point {
  hour: string;
  SafetyFirst: number;
  Balanced: number;
  Observasi: number | null;
}

export function WbgtChart({ rows, showObserved }: { rows: HourlyRow[]; showObserved: boolean }) {
  if (!rows.length) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="font-bold">WBGT per jam</h3>
        <p className="mt-2 text-sm text-slate-500">Data per jam tidak tersedia untuk pilihan ini.</p>
      </section>
    );
  }

  const points: Point[] = rows
    .slice()
    .sort((a, b) => a.hour - b.hour)
    .map((row) => ({
      hour: `${String(row.hour).padStart(2, "0")}:00`,
      SafetyFirst: row.wbgt_safety_c,
      Balanced: row.wbgt_balanced_c,
      Observasi: showObserved ? row.observed_c : null,
    }));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="mb-1 font-bold">WBGT per jam (°C)</h3>
      <p className="mb-3 text-xs text-slate-500">Pita warna = kategori risiko. Garis emas = ambang 27,8 / 30,6 / 33,4 °C.</p>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
            <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
            <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} unit="°" />
            <Tooltip formatter={(value: number) => `${Number(value).toFixed(2)} °C`} />
            <Legend />
            <ReferenceArea y1={20} y2={27.8} fill="#2E8B57" fillOpacity={0.08} />
            <ReferenceArea y1={27.8} y2={30.6} fill="#E6B800" fillOpacity={0.14} />
            <ReferenceArea y1={30.6} y2={33.4} fill="#C0392B" fillOpacity={0.10} />
            <ReferenceArea y1={33.4} y2={40} fill="#262626" fillOpacity={0.10} />
            <ReferenceLine y={27.8} stroke="#b45309" strokeDasharray="4 4" />
            <ReferenceLine y={30.6} stroke="#b45309" strokeDasharray="4 4" />
            <ReferenceLine y={33.4} stroke="#b45309" strokeDasharray="4 4" />
            <Line type="monotone" dataKey="SafetyFirst" name="Safety-first" stroke="#7B1E16" strokeWidth={3} dot={{ r: 3 }} />
            <Line type="monotone" dataKey="Balanced" name="Balanced" stroke="#2F5DA8" strokeWidth={2} strokeDasharray="6 4" dot={false} />
            {showObserved && (
              <Line type="monotone" dataKey="Observasi" name="Observasi" stroke="#64748B" strokeWidth={2} strokeDasharray="2 3" dot={false} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
