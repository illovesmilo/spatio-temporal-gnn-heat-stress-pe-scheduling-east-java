import type { AnyRecord } from "../types";

export function fmtCell(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toFixed(3);
  return String(value);
}

export function DataTable({ records, columns, caption }: { records: AnyRecord[]; columns?: string[]; caption?: string }) {
  if (!records?.length) return null;

  const cols = columns ?? Object.keys(records[0]).slice(0, 8);
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      {caption && <div className="border-b border-slate-100 px-3 py-2 text-sm font-semibold">{caption}</div>}
      <table className="min-w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {cols.map((col) => (
              <th key={col} className="border-b border-slate-200 px-3 py-2 font-semibold whitespace-nowrap">{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((row, index) => (
            <tr key={index} className={index % 2 ? "bg-slate-50/60" : "bg-white"}>
              {cols.map((col) => (
                <td key={col} className="border-b border-slate-100 px-3 py-2 whitespace-nowrap">{fmtCell(row[col])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
