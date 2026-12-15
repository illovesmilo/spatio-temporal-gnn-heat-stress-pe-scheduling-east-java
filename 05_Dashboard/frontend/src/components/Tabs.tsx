import { BarChart3, CalendarDays, FlaskConical, Map as MapIcon, Network, Sun } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useText } from "../i18n";
import { tabsText } from "../i18n/app";

export type TabId = "hari-ini" | "peta" | "mingguan" | "hasil" | "graf" | "metodologi";

const TABS: { id: TabId; Icon: typeof Sun; secondary?: boolean }[] = [
  { id: "hari-ini", Icon: Sun },
  { id: "peta", Icon: MapIcon },
  { id: "mingguan", Icon: CalendarDays },
  { id: "hasil", Icon: BarChart3, secondary: true },
  { id: "graf", Icon: Network, secondary: true },
  { id: "metodologi", Icon: FlaskConical, secondary: true },
];

export function Tabs({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  const s = useText(tabsText);
  const refs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useLayoutEffect(() => {
    const update = () => {
      const el = refs.current[active];
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [active]);

  return (
    <nav className="relative flex items-center gap-1 overflow-x-auto rounded-xl [scrollbar-width:none] border border-white/50 bg-white/55 p-1 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/60" role="tablist" aria-label={s.aria}>
      <span
        className="absolute top-1 bottom-1 rounded-lg bg-white shadow-sm transition-all duration-300 ease-out dark:bg-slate-950"
        style={{ left: indicator.left, width: indicator.width }}
        aria-hidden="true"
      />
      {TABS.map(({ id, Icon, secondary }, i) => {
        const selected = active === id;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(id)}
            className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
              secondary && !TABS[i - 1]?.secondary ? "ml-auto" : ""
            } ${
              selected
                ? "font-semibold text-slate-900 dark:text-white"
                : "font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {s.labels[id]}
          </button>
        );
      })}
    </nav>
  );
}
