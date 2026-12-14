import { useEffect, type ReactNode } from "react";
import { InfoTip } from "./InfoTip";

interface Props {
  title?: ReactNode;
  tip?: string;
  note?: ReactNode;
  action?: ReactNode;
  className?: string;
  id?: string;
  children?: ReactNode;
}

export const PANEL_CLASS =
  "panel rounded-2xl border border-white/70 bg-white/82 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_8px_24px_-12px_rgba(15,23,42,0.18)] backdrop-blur-xl dark:border-white/8 dark:bg-slate-900/72";

/** One listener for the whole page: feeds the hovered panel its cursor position for the spotlight. */
export function usePanelSpotlight() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const panel = (e.target as Element | null)?.closest?.(".panel") as HTMLElement | null;
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      panel.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      panel.style.setProperty("--my", `${e.clientY - rect.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);
}

export function Panel({ title, tip, note, action, className = "p-4", id, children }: Props) {
  return (
    <section id={id} className={`${PANEL_CLASS} ${className}`}>
      {(title || action) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && (
              <h3 className="flex items-center text-[15px] font-bold text-slate-900 dark:text-slate-100">
                {title}
                {tip && <InfoTip text={tip} />}
              </h3>
            )}
            {note && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{note}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
