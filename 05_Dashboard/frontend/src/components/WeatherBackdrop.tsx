import { useEffect, useRef } from "react";
import { SKIES, type ParticleKind, type SkyId } from "../lib/sky";

const SKY_IDS: SkyId[] = ["neutral", "Green", "Yellow", "Red", "Black"];

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  phase: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function spawn(kind: ParticleKind, w: number, h: number, anywhere: boolean): Particle {
  const base = { kind, x: rand(0, w), y: rand(0, h), age: anywhere ? rand(0, 300) : 0, phase: rand(0, Math.PI * 2) };
  if (kind === "dust") return { ...base, vx: rand(-0.2, 0.2), vy: rand(-0.12, 0.12), r: rand(0.8, 2), life: rand(500, 1000) };
  return { ...base, vx: rand(0.05, 0.25), vy: rand(-0.3, -0.1), r: rand(1, 2.4), life: rand(600, 1200) };
}

function colorOf(kind: ParticleKind, dark: boolean): string {
  if (kind === "dust") return dark ? "255, 210, 120" : "255, 190, 70";
  return dark ? "190, 215, 255" : "255, 255, 255";
}

/** Particles float above the cards (pointer-events off) and drift away from the cursor. */
function useParticles(canvasRef: React.RefObject<HTMLCanvasElement | null>, sky: SkyId) {
  const skyRef = useRef(sky);
  skyRef.current = sky;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: -9999, y: -9999 };
    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove);

    const { kind, count } = SKIES[skyRef.current].particles;
    const particles: Particle[] = Array.from({ length: count }, () => spawn(kind, w, h, true));

    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (document.hidden) return;

      const target = SKIES[skyRef.current].particles;
      const dark = document.documentElement.classList.contains("dark");
      if (particles.length < target.count) particles.push(spawn(target.kind, w, h, false));
      ctx.clearRect(0, 0, w, h);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age++;

        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < 12000) {
          const push = (1 - dist2 / 12000) * 0.6;
          const dist = Math.sqrt(dist2) || 1;
          p.x += (dx / dist) * push * 4;
          p.y += (dy / dist) * push * 4;
        }
        p.x += p.vx + Math.sin(p.age * 0.02 + p.phase) * 0.2;
        p.y += p.vy;

        const gone = p.age > p.life || p.y < -20 || p.x < -20 || p.x > w + 20 || p.y > h + 60;
        if (gone) {
          // Retire particles of the old sky; recycle the rest as the current kind.
          if (particles.length > target.count || p.kind !== target.kind) particles.splice(i, 1);
          else particles[i] = spawn(target.kind, w, h, false);
          continue;
        }

        const fade = Math.min(1, p.age / 40, (p.life - p.age) / 60);
        const flicker = 0.5 + 0.5 * Math.sin(p.age * 0.05 + p.phase);
        ctx.fillStyle = `rgba(${colorOf(p.kind, dark)}, ${fade * (0.2 + 0.35 * flicker)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [canvasRef]);
}

export function WeatherBackdrop({ sky }: { sky: SkyId }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useParticles(canvasRef, sky);

  const config = SKIES[sky];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--sky-accent", config.accent);
  }, [sky, config.accent]);

  return (
    <>
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        {SKY_IDS.map((id) => (
          <div key={id} className={`sky-layer sky-${id}`} data-on={id === sky} />
        ))}

        <div className="sky-rays" style={{ opacity: config.rays }} />

        <div
          className="sky-sun"
          style={{ "--sun": config.sun.color, "--sun-size": `${config.sun.size}px`, "--sun-glow": config.sun.glow } as React.CSSProperties}
        >
          <div className="sky-sun-glow" />
          <div className="sky-sun-corona" />
          <div className="sky-sun-core" />
        </div>

        <div className="sky-clouds" style={{ opacity: config.clouds }}>
          <div className="sky-cloud" style={{ top: "9%", animationDuration: "95s", animationDelay: "-20s", scale: "1.1" }} />
          <div className="sky-cloud" style={{ top: "22%", animationDuration: "130s", animationDelay: "-70s", scale: "0.8" }} />
          <div className="sky-cloud" style={{ top: "4%", animationDuration: "160s", animationDelay: "-120s", scale: "0.65" }} />
          <div className="sky-cloud" style={{ top: "30%", animationDuration: "110s", animationDelay: "-45s", scale: "1.3" }} />
        </div>

      </div>

      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-30 h-full w-full" aria-hidden="true" />
    </>
  );
}
