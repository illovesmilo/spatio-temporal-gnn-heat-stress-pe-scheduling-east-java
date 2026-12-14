import { Info } from "lucide-react";

export function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex items-center align-middle">
      <button
        type="button"
        aria-label={text}
        className="ml-1 inline-flex rounded-full text-slate-400 transition-colors hover:text-slate-700 focus:text-slate-700 focus:outline-none dark:text-slate-500 dark:hover:text-slate-200 dark:focus:text-slate-200"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-1.5 w-56 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-normal leading-snug text-slate-100 opacity-0 shadow-lg transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 dark:border-slate-600 dark:bg-slate-800"
      >
        {text}
      </span>
    </span>
  );
}
