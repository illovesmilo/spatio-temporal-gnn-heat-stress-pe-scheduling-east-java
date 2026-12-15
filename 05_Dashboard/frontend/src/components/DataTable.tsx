import { fmtNum, useI18n } from "../i18n";
import type { AnyRecord } from "../types";

function fmtCell(value: unknown, locale: string): string {
  if (value == null) return "–";
  if (typeof value === "number") return Number.isInteger(value) ? value.toLocaleString(locale) : fmtNum(value, locale, 3);
  return String(value);
}

export function DataTable({ records, columns, caption }: { records: AnyRecord[]; columns?: string[]; caption?: string }) {
  const { locale } = useI18n();
  if (!records?.length) return null;

  const cols = columns ?? Object.keys(records[0]).slice(0, 8);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white/60 dark:border-slate-800 dark:bg-slate-900/40">
      {caption && <div className="border-b border-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">{caption}</div>}
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="text-xs text-slate-500 dark:text-slate-400">
            <tr>
              {cols.map((col) => (
                <th key={col} className="border-b border-slate-100 px-4 py-2 font-semibold whitespace-nowrap dark:border-slate-800">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((row, index) => (
              <tr key={index} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                {cols.map((col) => {
                  const value = row[col];
                  return (
                    <td
                      key={col}
                      className={`border-b border-slate-100 px-4 py-2 whitespace-nowrap text-slate-800 dark:border-slate-800/70 dark:text-slate-200 ${
                        typeof value === "number" ? "font-mono-num text-right text-[13px]" : ""
                      }`}
                    >
                      {fmtCell(value, locale)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
