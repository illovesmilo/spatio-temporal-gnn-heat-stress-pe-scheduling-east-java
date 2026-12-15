import { useEffect, useState } from "react";
import { useText } from "../i18n";
import { splashText } from "../i18n/app";
import { FLAG_COLOR } from "../lib/flags";

// A hot day in miniature: the eight school hours heating up through the categories.
const DAY = ["Green", "Yellow", "Red", "Black", "Black", "Black", "Red", "Yellow"];
const TITLE = "Jam Merah PJOK";
const MIN_MS = 1900;

export function StartupSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const s = useText(splashText);
  const [minElapsed, setMinElapsed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setMinElapsed(true), reduced ? 0 : MIN_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready || !minElapsed) return;
    setLeaving(true);
    onDone();
  }, [ready, minElapsed, onDone]);

  useEffect(() => {
    if (!leaving) return;
    const t = window.setTimeout(() => setGone(true), 900);
    return () => window.clearTimeout(t);
  }, [leaving]);

  if (gone) return null;

  return (
    <div
      className={`splash fixed inset-0 z-[60] grid cursor-pointer place-items-center bg-[var(--page)] px-6 ${leaving ? "splash-leave" : ""}`}
      onClick={() => setMinElapsed(true)}
      aria-hidden={leaving}
      role="status"
      aria-label={s.aria}
    >
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 240 150" className="w-60 sm:w-72" fill="none">
          <defs>
            <radialGradient id="splash-sun" cx="40%" cy="38%">
              <stop offset="0%" stopColor="#fffbea" />
              <stop offset="60%" stopColor="#ffb02e" />
              <stop offset="100%" stopColor="#ea580c" />
            </radialGradient>
            <radialGradient id="splash-glow">
              <stop offset="0%" stopColor="#ffb02e" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#ffb02e" stopOpacity="0" />
            </radialGradient>
            <clipPath id="above-horizon">
              <rect x="0" y="0" width="240" height="96" />
            </clipPath>
          </defs>

          <g clipPath="url(#above-horizon)">
            <g className="splash-sun">
              <circle cx="120" cy="78" r="58" fill="url(#splash-glow)" />
              <g className="splash-rays">
                {Array.from({ length: 16 }, (_, i) => (
                  <line key={i} x1="120" y1="40" x2="120" y2="30" stroke="#ffb02e" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 22.5} 120 78)`} />
                ))}
              </g>
              <circle cx="120" cy="78" r="26" fill="url(#splash-sun)" />
            </g>
          </g>

          <line x1="20" y1="96" x2="220" y2="96" className="splash-horizon stroke-slate-400 dark:stroke-slate-500" strokeWidth="2" strokeLinecap="round" />

          {DAY.map((label, i) => (
            <g key={i}>
              <rect
                x={46 + i * 19}
                y={106}
                width={14}
                height={26}
                rx={4}
                fill={FLAG_COLOR[label]}
                className="splash-bar"
                style={{ animationDelay: `${700 + i * 90}ms` }}
              />
              <text x={53 + i * 19} y={144} textAnchor="middle" className="fill-slate-400 font-mono-num text-[7px] dark:fill-slate-500">
                {String(7 + i).padStart(2, "0")}
              </text>
            </g>
          ))}
        </svg>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white" aria-label={TITLE}>
          {[...TITLE].map((ch, i) => (
            <span key={i} className="splash-letter inline-block whitespace-pre" style={{ animationDelay: `${300 + i * 35}ms` }}>
              {ch}
            </span>
          ))}
        </h1>
        <p className="splash-sub mt-1.5 text-sm text-slate-500 dark:text-slate-400">{s.sub}</p>
      </div>
    </div>
  );
}
