import { useFlags } from "../lib/flags";
import { SKIES, skyIdOf } from "../lib/sky";

const WAVE = "M4 0 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0";

/** Animated weather-style glyph: sun behind a cloud when safe, sun with heat waves as it gets hotter. */
export function ConditionIcon({ category, className = "h-24 w-24" }: { category: string; className?: string }) {
  const flags = useFlags();

  const sun = SKIES[skyIdOf(category)].sun.color;
  const hot = category === "Red" || category === "Black";
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);

  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={flags.meta(category).name}>
      <defs>
        <radialGradient id={`core-${category}`} cx="40%" cy="38%">
          <stop offset="0%" stopColor="#fffbea" />
          <stop offset="60%" stopColor={sun} />
          <stop offset="100%" stopColor={category === "Black" ? "#c2410c" : sun} />
        </radialGradient>
      </defs>

      <g transform={`translate(60 ${hot ? 50 : 54})`}>
        <circle r={hot ? 40 : 34} fill={sun} opacity="0.18" className="origin-center animate-pulse" />
        <g style={{ animation: "spin 24s linear infinite" }}>
          {rays.map((deg) => (
            <line
              key={deg}
              x1="0"
              y1={hot ? -30 : -27}
              x2="0"
              y2={hot ? -39 : -34}
              stroke={sun}
              strokeWidth={category === "Black" ? 4 : 3}
              strokeLinecap="round"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
        <circle r={hot ? 22 : 19} fill={`url(#core-${category})`} />
      </g>

      {category === "Green" && (
        <g className="animate-float">
          <path
            d="M34 96 h50 a15 15 0 0 0 0 -30 a20 20 0 0 0 -38 -4 a14 14 0 0 0 -12 34 z"
            fill="#ffffff"
            stroke="#cbd5e1"
            strokeWidth="1.5"
            transform="translate(10 -4)"
          />
        </g>
      )}

      {category === "Yellow" && (
        <g className="animate-float">
          <path d="M92 74 c-7 10 -11 15 -11 21 a11 11 0 0 0 22 0 c0 -6 -4 -11 -11 -21 z" fill="#38bdf8" stroke="#ffffff" strokeWidth="2" />
        </g>
      )}

      {hot &&
        [0, 1, 2].map((i) => (
          <path
            key={i}
            d={WAVE}
            transform={`translate(${26 + i * 2} ${88 + i * 9})`}
            fill="none"
            stroke={category === "Black" ? "#dc2626" : "#f97316"}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="10 2"
            opacity={1 - i * 0.25}
            style={{ animation: `wave ${1.2 + i * 0.3}s linear infinite` }}
          />
        ))}
    </svg>
  );
}
