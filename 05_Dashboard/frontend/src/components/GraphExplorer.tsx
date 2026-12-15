import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Crosshair, Maximize2, Minus, Orbit, Plus, RotateCw, Search, Tags, Undo2, Waypoints, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { fetchGraph } from "../data";
import { fmtNum, useI18n, useText } from "../i18n";
import { graphText } from "../i18n/graph";
import { FLAG_COLOR, FLAG_ORDER, hh, useFlags } from "../lib/flags";
import type { DailyPlan, GraphData, GraphNode, HourlyRow } from "../types";
import { PANEL_CLASS } from "./Panel";

type EdgeKind = "elevation" | "adjacent" | "combined";

interface Pt {
  x: number;
  y: number;
}

interface Body extends Pt {
  h: number;
  vx: number;
  vy: number;
}

interface View extends Pt {
  k: number;
}

interface Camera {
  yaw: number;
  pitch: number;
}

interface Link {
  key: string;
  kind: EdgeKind;
  src: string;
  dst: string;
  w: number;
  norm: number;
  diff_m?: number;
  km?: number;
  rel?: string;
}

interface Neighbour {
  node: GraphNode;
  link: Link;
}

interface Model {
  nodes: GraphNode[];
  byId: Map<string, GraphNode>;
  links: Record<EdgeKind, Link[]>;
  linkByKey: Map<string, Link>;
  neighbours: Record<EdgeKind, Map<string, Neighbour[]>>;
  home: Map<string, Pt & { h: number }>;
  center: Pt;
}

interface Risk {
  category: string;
  wbgt: number | null;
}

type Target = { kind: "node" | "link"; id: string };
type Hover = Target & Pt;

type Gesture =
  | { kind: "drag"; pointer: number; sx: number; sy: number; moved: boolean; id: string; from: Pt }
  | { kind: "pan"; pointer: number; sx: number; sy: number; moved: boolean; link: string | null; from: View }
  | { kind: "orbit"; pointer: number; sx: number; sy: number; moved: boolean; link: string | null; from: Camera };

interface Props {
  date: string;
  dates: string[];
  onDate: (date: string) => void;
  plans: DailyPlan[];
  hourlyRows: HourlyRow[];
  selectedRegionId: string;
  onSelectRegion: (id: string) => void;
}

const EDGE_KINDS: EdgeKind[] = ["adjacent", "elevation", "combined"];
const EDGE_COLOR: Record<EdgeKind, string> = { elevation: "#0ea5e9", adjacent: "#10b981", combined: "#8b5cf6" };
const WORLD_W = 1000;
const MIN_K = 0.25;
const MAX_K = 6;
const FIT_PAD = 48;
const DIM = 0.25;
const HEIGHT_SCALE = 10;
const PITCH_3D = 58;
const DEG = Math.PI / 180;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fmtWeight = (w: number) => w.toFixed(Math.abs(w) >= 0.01 ? 3 : 4);
const nodeRadius = (degree: number) => 6 + Math.min(degree, 8) * 0.7;

// Orthographic camera around the layout centre: yaw spins the ground plane, pitch tilts it so height (elevation) shows.
const project = (p: Pt, h: number, cam: Camera, c: Pt): Pt => {
  const [cy, sy, cp, sp] = [Math.cos(cam.yaw * DEG), Math.sin(cam.yaw * DEG), Math.cos(cam.pitch * DEG), Math.sin(cam.pitch * DEG)];
  const gx = (p.x - c.x) * cy - (p.y - c.y) * sy;
  const gy = (p.x - c.x) * sy + (p.y - c.y) * cy;
  return { x: gx, y: gy * cp - h * sp };
};

// Screen-space delta back onto the ground plane, for dragging nodes under a tilted camera.
const unproject = (dx: number, dy: number, cam: Camera): Pt => {
  const [cy, sy] = [Math.cos(cam.yaw * DEG), Math.sin(cam.yaw * DEG)];
  const gy = dy / Math.cos(cam.pitch * DEG);
  return { x: dx * cy + gy * sy, y: -dx * sy + gy * cy };
};

// Geographic home layout, edge lists per kind and an adjacency index, built once per dataset.
function buildModel(data: GraphData): Model {
  const lons = data.nodes.map((n) => n.lon);
  const lats = data.nodes.map((n) => n.lat);
  const minLon = Math.min(...lons);
  const maxLat = Math.max(...lats);
  const scale = WORLD_W / (Math.max(...lons) - minLon || 1);
  const home = new Map(
    data.nodes.map((n) => [n.id, { x: (n.lon - minLon) * scale, y: (maxLat - n.lat) * scale, h: Math.sqrt(Math.max(n.elevation, 0)) * HEIGHT_SCALE }]),
  );

  const byId = new Map(data.nodes.map((n) => [n.id, n]));
  const linkByKey = new Map<string, Link>();
  const links = {} as Record<EdgeKind, Link[]>;
  const neighbours = {} as Record<EdgeKind, Map<string, Neighbour[]>>;
  for (const kind of EDGE_KINDS) {
    const maxW = Math.max(...data[kind].map((e) => e.w)) || 1;
    links[kind] = data[kind].map((e) => ({ ...e, key: `${kind}:${e.src}-${e.dst}`, kind, norm: e.w / maxW }));
    neighbours[kind] = new Map(data.nodes.map((n) => [n.id, []]));
    for (const link of links[kind]) {
      linkByKey.set(link.key, link);
      neighbours[kind].get(link.src)?.push({ node: byId.get(link.dst)!, link });
      neighbours[kind].get(link.dst)?.push({ node: byId.get(link.src)!, link });
    }
    for (const list of neighbours[kind].values()) list.sort((a, b) => b.link.w - a.link.w);
  }

  const pts = [...home.values()];
  const center = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
  return { nodes: data.nodes, byId, links, linkByKey, neighbours, home, center };
}

function ToolButton({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
        active
          ? "bg-sky-600 text-white hover:bg-sky-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
        active
          ? "border-sky-500 bg-sky-50 text-sky-800 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-200"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</div>
      <div className="font-mono-num truncate text-xs font-semibold text-slate-800 dark:text-slate-100" title={value}>
        {value}
      </div>
    </div>
  );
}

function NodeRow({ name, color, meta, onClick }: { name: string; color: string; meta?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
    >
      <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        <span className="truncate">{name}</span>
      </span>
      {meta && <span className="font-mono-num shrink-0 text-[11px] text-slate-500 dark:text-slate-400">{meta}</span>}
    </button>
  );
}

const FIELD =
  "h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";
const LABEL = "text-[11px] font-semibold text-slate-500 dark:text-slate-400";

export function GraphExplorer({ date, dates, onDate, plans, hourlyRows, selectedRegionId, onSelectRegion }: Props) {
  const s = useText(graphText);
  const { locale } = useI18n();
  const flags = useFlags();
  const { data, isError } = useQuery({ queryKey: ["graph"], queryFn: fetchGraph });
  const model = useMemo(() => (data ? buildModel(data) : null), [data]);

  const [kind, setKind] = useState<EdgeKind>("adjacent");
  const [selection, setSelection] = useState<Target | null>({ kind: "node", id: selectedRegionId });
  const [hover, setHover] = useState<Hover | null>(null);
  const [query, setQuery] = useState("");
  const [cats, setCats] = useState<ReadonlySet<string>>(new Set());
  const [minWbgt, setMinWbgt] = useState<number | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [physics, setPhysics] = useState(false);
  const [labels, setLabels] = useState(false);
  const [is3d, setIs3d] = useState(true);
  const [spin, setSpin] = useState(false);

  // Per-frame state lives in refs and is painted straight to the DOM, so pan, drag and physics never re-render React.
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const stageRef = useRef<SVGGElement>(null);
  const nodeEls = useRef(new Map<string, SVGGElement>());
  const linkEls = useRef(new Map<string, SVGGElement>());
  const bodies = useRef(new Map<string, Body>());
  const view = useRef<View>({ x: 0, y: 0, k: 1 });
  const size = useRef({ w: 0, h: 0 });
  const gesture = useRef<Gesture | null>(null);
  const alpha = useRef(0);
  const raf = useRef(0);
  const needsFit = useRef(true);
  const fitOnSettle = useRef(false);
  const cam = useRef<Camera>({ yaw: -20, pitch: PITCH_3D });
  const live = useRef({ model, kind, physics, is3d });
  live.current = { model, kind, physics, is3d };

  const paint = useCallback(() => {
    const { x, y, k } = view.current;
    stageRef.current?.setAttribute("transform", `translate(${x} ${y}) scale(${k})`);

    const m = live.current.model;
    if (!m) return;
    const screen = new Map<string, Pt>();
    for (const [id, b] of bodies.current) screen.set(id, project(b, b.h, cam.current, m.center));

    for (const [id, el] of nodeEls.current) {
      const b = bodies.current.get(id);
      const p = screen.get(id);
      if (!b || !p) continue;
      el.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${1 / k})`);
      const ground = project(b, 0, cam.current, m.center);
      const [stem, foot] = el.children;
      const gx = String((ground.x - p.x) * k);
      const gy = String((ground.y - p.y) * k);
      stem.setAttribute("x2", gx);
      stem.setAttribute("y2", gy);
      foot.setAttribute("cx", gx);
      foot.setAttribute("cy", gy);
    }

    for (const [key, el] of linkEls.current) {
      const link = m.linkByKey.get(key);
      const a = link && screen.get(link.src);
      const b = link && screen.get(link.dst);
      if (!a || !b) continue;
      for (const line of el.children) {
        line.setAttribute("x1", String(a.x));
        line.setAttribute("y1", String(a.y));
        line.setAttribute("x2", String(b.x));
        line.setAttribute("y2", String(b.y));
      }
    }
  }, []);

  const fit = useCallback(() => {
    const { w, h } = size.current;
    const m = live.current.model;
    if (!w || !h || !m || !bodies.current.size) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const b of bodies.current.values()) {
      for (const p of [project(b, b.h, cam.current, m.center), project(b, 0, cam.current, m.center)]) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }
    }

    const k = clamp(Math.min((w - FIT_PAD * 2) / (maxX - minX || 1), (h - FIT_PAD * 2) / (maxY - minY || 1)), MIN_K, MAX_K);
    view.current = { k, x: w / 2 - ((minX + maxX) / 2) * k, y: h / 2 - ((minY + maxY) / 2) * k };
    needsFit.current = false;
    paint();
  }, [paint]);

  const zoomAt = useCallback(
    (factor: number, sx = size.current.w / 2, sy = size.current.h / 2) => {
      const v = view.current;
      const k = clamp(v.k * factor, MIN_K, MAX_K);
      view.current = { k, x: sx - ((sx - v.x) * k) / v.k, y: sy - ((sy - v.y) * k) / v.k };
      paint();
    },
    [paint],
  );

  // Simple force layout: pairwise repulsion, springs along the visible links, a weak pull to the centre.
  const step = useCallback(() => {
    raf.current = 0;
    const { model: m, kind: kNow, physics: on } = live.current;
    if (!m || !on) return;
    const a = alpha.current;
    const list = [...bodies.current.entries()];

    for (let i = 0; i < list.length; i++) {
      const p = list[i][1];
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j][1];
        const dx = q.x - p.x || 0.1;
        const dy = q.y - p.y || 0.1;
        const d2 = Math.max(dx * dx + dy * dy, 100);
        const f = (6000 * a) / (d2 * Math.sqrt(d2));
        p.vx -= dx * f;
        p.vy -= dy * f;
        q.vx += dx * f;
        q.vy += dy * f;
      }
    }

    for (const link of m.links[kNow]) {
      const p = bodies.current.get(link.src)!;
      const q = bodies.current.get(link.dst)!;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = ((d - 130) * 0.04 * a * (0.4 + link.norm * 0.6)) / d;
      p.vx += dx * f;
      p.vy += dy * f;
      q.vx -= dx * f;
      q.vy -= dy * f;
    }

    const held = gesture.current?.kind === "drag" ? gesture.current.id : null;
    for (const [id, b] of list) {
      b.vx = (b.vx + (m.center.x - b.x) * 0.004 * a) * 0.6;
      b.vy = (b.vy + (m.center.y - b.y) * 0.004 * a) * 0.6;
      if (id === held) continue;
      b.x += clamp(b.vx, -20, 20);
      b.y += clamp(b.vy, -20, 20);
    }

    alpha.current *= 0.985;
    paint();
    if (alpha.current > 0.02 || held) raf.current = requestAnimationFrame(step);
    else if (fitOnSettle.current) {
      fitOnSettle.current = false;
      fit();
    }
  }, [paint, fit]);

  const kick = useCallback(
    (energy: number) => {
      alpha.current = Math.max(alpha.current, energy);
      if (live.current.physics && !raf.current) raf.current = requestAnimationFrame(step);
    },
    [step],
  );

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    if (!physics) return;
    fitOnSettle.current = true;
    kick(1);
  }, [physics, kind, kick]);

  useEffect(() => {
    if (!spin) return;
    let frame = requestAnimationFrame(function turn() {
      cam.current = { ...cam.current, yaw: (cam.current.yaw + 0.15) % 360 };
      paint();
      frame = requestAnimationFrame(turn);
    });
    return () => cancelAnimationFrame(frame);
  }, [spin, paint]);

  useLayoutEffect(() => {
    if (!model) return;
    bodies.current = new Map([...model.home].map(([id, p]) => [id, { ...p, vx: 0, vy: 0 }]));
    needsFit.current = true;
  }, [model]);

  // Positions are owned by refs, so every render repaints them onto freshly mounted elements.
  useLayoutEffect(() => {
    if (needsFit.current) fit();
    else paint();
  });

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => {
      size.current = { w: entry.contentRect.width, h: entry.contentRect.height };
      if (needsFit.current) fit();
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [model, fit]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX - rect.left, e.clientY - rect.top);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [model, zoomAt]);

  const hourlyHours = useMemo(() => [...new Set(hourlyRows.map((r) => r.hour))].sort((a, b) => a - b), [hourlyRows]);
  const activeHour = hour != null && hourlyHours.includes(hour) ? hour : null;

  const risk = useMemo(() => {
    const out = new Map<string, Risk>();
    for (const p of plans) out.set(p.region_id, { category: p.forecast_worst_category, wbgt: p.forecast_max_wbgt_safety_c });
    if (activeHour != null) {
      for (const r of hourlyRows) if (r.hour === activeHour) out.set(r.region_id, { category: r.category_safety, wbgt: r.wbgt_safety_c });
    }
    return out;
  }, [plans, hourlyRows, activeHour]);

  const wbgtRange = useMemo(() => {
    const values = [...risk.values()].flatMap((r) => (r.wbgt == null ? [] : [r.wbgt]));
    return values.length ? { lo: Math.floor(Math.min(...values)), hi: Math.ceil(Math.max(...values)) } : null;
  }, [risk]);

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const n of model?.nodes ?? []) {
      const c = risk.get(n.id)?.category;
      if (c) counts[c] = (counts[c] ?? 0) + 1;
    }
    return counts;
  }, [model, risk]);

  const q = query.trim().toLowerCase();
  const filtering = q !== "" || cats.size > 0 || minWbgt != null;

  const matches = useMemo(() => {
    if (!model || !filtering) return null;
    return new Set(
      model.nodes
        .filter((n) => {
          const r = risk.get(n.id);
          if (q && !n.name.toLowerCase().includes(q) && !n.id.includes(q)) return false;
          if (cats.size && !(r && cats.has(r.category))) return false;
          return minWbgt == null || (r?.wbgt != null && r.wbgt >= minWbgt);
        })
        .map((n) => n.id),
    );
  }, [model, filtering, q, cats, minWbgt, risk]);

  // What to emphasise: filter matches first, else the hovered or selected node or link, each with its neighbours.
  const emphasis = useMemo(() => {
    if (!model) return null;
    const focus = hover ?? selection;
    const primary = matches ?? (focus?.kind === "node" ? new Set([focus.id]) : null);
    if (primary) {
      const secondary = new Set<string>();
      for (const id of primary) for (const nb of model.neighbours[kind].get(id) ?? []) secondary.add(nb.node.id);
      return { primary, secondary };
    }
    const link = focus?.kind === "link" ? model.linkByKey.get(focus.id) : undefined;
    return link ? { primary: new Set([link.src, link.dst]), secondary: new Set<string>() } : null;
  }, [model, matches, hover, selection, kind]);

  const select = useCallback(
    (target: Target | null) => {
      setSelection(target);
      if (target?.kind === "node") onSelectRegion(target.id);
    },
    [onSelectRegion],
  );

  const focusNode = useCallback(
    (id: string) => {
      select({ kind: "node", id });
      const b = bodies.current.get(id);
      if (!b || !model) return;
      const p = project(b, b.h, cam.current, model.center);
      const k = Math.max(view.current.k, 1.2);
      view.current = { k, x: size.current.w / 2 - p.x * k, y: size.current.h / 2 - p.y * k };
      paint();
    },
    [select, paint, model],
  );

  const resetLayout = () => {
    if (!model) return;
    setPhysics(false);
    setSpin(false);
    cam.current = { yaw: is3d ? -20 : 0, pitch: is3d ? PITCH_3D : 0 };
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    bodies.current = new Map([...model.home].map(([id, p]) => [id, { ...p, vx: 0, vy: 0 }]));
    fit();
  };

  const rotate = () => {
    cam.current = { ...cam.current, yaw: cam.current.yaw + 15 };
    paint();
  };

  const toggle3d = (on: boolean) => {
    setIs3d(on);
    if (!on) setSpin(false);
    cam.current = { ...cam.current, pitch: on ? PITCH_3D : 0 };
    fit();
  };

  const clearFilters = () => {
    setQuery("");
    setCats(new Set());
    setMinWbgt(null);
  };

  const toggleCat = (c: string) =>
    setCats((prev) => {
      const next = new Set(prev);
      if (!next.delete(c)) next.add(c);
      return next;
    });

  const targetOf = (el: EventTarget | null): Target | null => {
    const hit = (el as Element | null)?.closest?.("[data-node],[data-link]");
    if (!hit) return null;
    const node = hit.getAttribute("data-node");
    return node ? { kind: "node", id: node } : { kind: "link", id: hit.getAttribute("data-link")! };
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const t = targetOf(e.target);
    const base = { pointer: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false };
    const body = t?.kind === "node" && e.button === 0 ? bodies.current.get(t.id) : undefined;
    const link = t?.kind === "link" ? t.id : null;
    const orbit = live.current.is3d && e.button === 0 && !e.shiftKey;
    gesture.current = body
      ? { ...base, kind: "drag", id: t!.id, from: { x: body.x, y: body.y } }
      : orbit
        ? { ...base, kind: "orbit", link, from: { ...cam.current } }
        : { ...base, kind: "pan", link, from: { ...view.current } };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHover(null);
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) < 4) return;
    g.moved = true;

    if (g.kind === "pan") {
      view.current = { ...g.from, x: g.from.x + dx, y: g.from.y + dy };
      paint();
      return;
    }

    if (g.kind === "orbit") {
      cam.current = { yaw: g.from.yaw + dx * 0.3, pitch: clamp(g.from.pitch - dy * 0.25, 10, 80) };
      paint();
      return;
    }

    const b = bodies.current.get(g.id);
    if (!b) return;
    const d = unproject(dx / view.current.k, dy / view.current.k, cam.current);
    b.x = g.from.x + d.x;
    b.y = g.from.y + d.y;
    b.vx = b.vy = 0;
    if (live.current.physics) kick(0.3);
    else paint();
  };

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    gesture.current = null;
    e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.moved) return;

    if (g.kind === "drag") select({ kind: "node", id: g.id });
    else select(g.link ? { kind: "link", id: g.link } : null);
  };

  const onPointerOver = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (gesture.current) return;
    const t = targetOf(e.target);
    const rect = boxRef.current!.getBoundingClientRect();
    setHover((prev) =>
      !t ? null : prev?.id === t.id ? prev : { ...t, x: e.clientX - rect.left, y: e.clientY - rect.top },
    );
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, () => void> = {
      "+": () => zoomAt(1.25),
      "=": () => zoomAt(1.25),
      "-": () => zoomAt(0.8),
      "0": fit,
      Escape: () => select(null),
    };
    const run = actions[e.key];
    if (!run) return;
    e.preventDefault();
    run();
  };

  if (isError) return <div className={`${PANEL_CLASS} p-5 text-sm text-red-700 dark:text-red-300`}>{s.loadError}</div>;
  if (!model) return <div className={`${PANEL_CLASS} h-[640px] animate-pulse`} />;

  const colorOf = (id: string) => FLAG_COLOR[risk.get(id)?.category ?? ""] ?? "#94a3b8";
  const links = model.links[kind];
  const dateIdx = dates.indexOf(date);
  const searchHits = q ? model.nodes.filter((n) => matches?.has(n.id)) : [];
  const selNode = selection?.kind === "node" ? model.byId.get(selection.id) : undefined;
  const selLink = selection?.kind === "link" ? model.linkByKey.get(selection.id) : undefined;
  const relName = (rel?: string) => (rel === "both" ? s.both : rel === "adjacent" || rel === "elevation" ? s.kinds[rel] : rel);
  const linkMeta = (l: Link) => (l.km != null ? `${l.km} km` : l.diff_m != null ? `Δ ${l.diff_m} m` : `w ${fmtWeight(l.w)}`);
  const wbgtText = (id: string) => {
    const w = risk.get(id)?.wbgt;
    return w == null ? "–" : `${fmtNum(w, locale)} °C`;
  };

  const hoverNode = hover?.kind === "node" ? model.byId.get(hover.id) : undefined;
  const hoverLink = hover?.kind === "link" ? model.linkByKey.get(hover.id) : undefined;

  return (
    <section className={`${PANEL_CLASS} p-4 sm:p-5`}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{s.title}</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{s.intro}</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || !searchHits[0]) return;
              focusNode(searchHits[0].id);
              setQuery("");
            }}
            placeholder={s.search}
            aria-label={s.search}
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={s.clearSearch}
              className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {q && (
            <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
              {searchHits.length === 0 ? (
                <li className="px-2 py-2 text-xs text-slate-500 dark:text-slate-400">{s.noMatch}</li>
              ) : (
                searchHits.slice(0, 8).map((n) => (
                  <li key={n.id}>
                    <NodeRow
                      name={n.name}
                      color={colorOf(n.id)}
                      meta={n.id}
                      onClick={() => {
                        focusNode(n.id);
                        setQuery("");
                      }}
                    />
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
      </header>

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={dateIdx <= 0}
            onClick={() => onDate(dates[dateIdx - 1])}
            aria-label={s.prevDate}
            className={`${FIELD} disabled:opacity-40`}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className={`${FIELD} font-mono-num inline-flex items-center`}>{date}</span>
          <button
            type="button"
            disabled={dateIdx < 0 || dateIdx >= dates.length - 1}
            onClick={() => onDate(dates[dateIdx + 1])}
            aria-label={s.nextDate}
            className={`${FIELD} disabled:opacity-40`}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <label className="flex items-center gap-1.5">
          <span className={LABEL}>{s.hour}</span>
          <select
            value={activeHour ?? ""}
            onChange={(e) => setHour(e.target.value === "" ? null : Number(e.target.value))}
            className={FIELD}
          >
            <option value="">{s.dailyPeak}</option>
            {hourlyHours.map((h) => (
              <option key={h} value={h}>
                {hh(h)}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-1.5">
          <span className={LABEL}>{s.links}</span>
          <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800" role="radiogroup" aria-label={s.links}>
            {EDGE_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => {
                  setKind(k);
                  if (selection?.kind === "link") setSelection(null);
                }}
                className={`inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
                  kind === k
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-slate-100"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: EDGE_COLOR[k] }} />
                {s.kinds[k]}
              </button>
            ))}
          </div>
        </div>

        {wbgtRange && (
          <label className="flex items-center gap-1.5">
            <span className={LABEL}>{s.minWbgt}</span>
            <input
              type="range"
              min={wbgtRange.lo}
              max={wbgtRange.hi}
              step={0.5}
              value={minWbgt ?? wbgtRange.lo}
              onChange={(e) => setMinWbgt(Number(e.target.value) <= wbgtRange.lo ? null : Number(e.target.value))}
              className="w-28 accent-sky-600"
            />
            <span className="font-mono-num w-14 text-xs font-semibold text-slate-700 dark:text-slate-200">
              {minWbgt == null ? s.off : `${fmtNum(minWbgt, locale)}°`}
            </span>
          </label>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          <span className={LABEL}>{s.heat}</span>
          {FLAG_ORDER.map((c) => (
            <Chip key={c} active={cats.has(c)} onClick={() => toggleCat(c)}>
              <span className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ backgroundColor: FLAG_COLOR[c] }} />
              {flags.meta(c).name}
              <span className="font-mono-num opacity-60">{catCounts[c] ?? 0}</span>
            </Chip>
          ))}
        </div>

        {filtering && (
          <button
            type="button"
            onClick={clearFilters}
            className="ml-auto text-xs font-semibold text-sky-700 hover:text-sky-900 dark:text-sky-300 dark:hover:text-sky-100"
          >
            {s.clearFilters}
          </button>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={boxRef}
          tabIndex={0}
          onKeyDown={onKeyDown}
          className="relative h-[560px] overflow-hidden rounded-xl border border-slate-200/80 bg-[radial-gradient(circle,rgba(100,116,139,0.18)_1px,transparent_1px)] [background-size:18px_18px] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 dark:border-slate-800"
        >
          <svg
            ref={svgRef}
            className="h-full w-full touch-none select-none"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerOver={onPointerOver}
            onPointerLeave={() => setHover(null)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <g ref={stageRef}>
              {links.map((l) => {
                const lit = emphasis ? emphasis.primary.has(l.src) || emphasis.primary.has(l.dst) : true;
                const ends = emphasis ? [l.src, l.dst].every((id) => emphasis.primary.has(id) || emphasis.secondary.has(id)) : true;
                const chosen = selection?.id === l.key || hover?.id === l.key;
                return (
                  <g
                    key={l.key}
                    data-link={l.key}
                    ref={(el) => void (el ? linkEls.current.set(l.key, el) : linkEls.current.delete(l.key))}
                    className="cursor-pointer"
                    opacity={lit && ends ? 1 : DIM}
                  >
                    <line
                      stroke={EDGE_COLOR[kind]}
                      strokeOpacity={chosen ? 1 : emphasis && lit ? 0.85 : 0.45}
                      strokeWidth={chosen ? 4 : 1 + l.norm * 2.5}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                    <line stroke="transparent" strokeWidth={12} vectorEffect="non-scaling-stroke" />
                  </g>
                );
              })}

              {model.nodes.map((n) => {
                const r = nodeRadius(model.neighbours[kind].get(n.id)?.length ?? 0);
                const primary = emphasis?.primary.has(n.id) ?? false;
                const dim = emphasis != null && !primary && !emphasis.secondary.has(n.id);
                const selected = selection?.id === n.id;
                const ego = emphasis?.primary.size === 1 && emphasis.secondary.has(n.id);
                const showLabel = labels || selected || hover?.id === n.id || ego || (primary && emphasis!.primary.size <= 12);
                const shape = { fill: colorOf(n.id), className: "stroke-white dark:stroke-slate-300", strokeWidth: 1.5 };
                return (
                  <g
                    key={n.id}
                    data-node={n.id}
                    ref={(el) => void (el ? nodeEls.current.set(n.id, el) : nodeEls.current.delete(n.id))}
                    className="cursor-grab active:cursor-grabbing"
                    opacity={dim ? DIM : 1}
                  >
                    <line className="pointer-events-none stroke-slate-500/50 dark:stroke-slate-400/50" strokeWidth={1.25} />
                    <circle r={is3d ? 2.5 : 0} className="pointer-events-none fill-slate-500/50 dark:fill-slate-400/50" />
                    {selected && <circle r={r + 5} fill="none" className="stroke-sky-500" strokeWidth={2} />}
                    {n.is_city ? <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={3} {...shape} /> : <circle r={r} {...shape} />}
                    {showLabel && (
                      <text
                        y={r + 13}
                        textAnchor="middle"
                        paintOrder="stroke"
                        strokeWidth={3}
                        className="pointer-events-none fill-slate-800 stroke-white text-[11px] font-semibold dark:fill-slate-100 dark:stroke-slate-900"
                      >
                        {n.name}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="absolute top-2 left-2 flex items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-200 bg-white/90 p-0.5 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/85" role="radiogroup" aria-label={s.view}>
              {[false, true].map((on) => (
                <button
                  key={String(on)}
                  type="button"
                  role="radio"
                  aria-checked={is3d === on}
                  onClick={() => toggle3d(on)}
                  className={`h-6 rounded px-2 text-[11px] font-bold transition-colors ${
                    is3d === on ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  }`}
                >
                  {on ? "3D" : "2D"}
                </button>
              ))}
            </div>
            <span className="rounded-md bg-white/85 px-2 py-1 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-slate-300">
              {matches ? s.matches(matches.size) : s.counts(model.nodes.length, links.length)}
            </span>
          </div>

          <div className="absolute top-2 right-2 flex flex-col gap-0.5 rounded-lg border border-slate-200 bg-white/90 p-0.5 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/85">
            <ToolButton label={s.zoomIn} onClick={() => zoomAt(1.25)}>
              <Plus className="h-4 w-4" />
            </ToolButton>
            <ToolButton label={s.zoomOut} onClick={() => zoomAt(0.8)}>
              <Minus className="h-4 w-4" />
            </ToolButton>
            <ToolButton label={s.fit} onClick={fit}>
              <Maximize2 className="h-4 w-4" />
            </ToolButton>
            <ToolButton label={s.reset} onClick={resetLayout}>
              <Undo2 className="h-4 w-4" />
            </ToolButton>
            <ToolButton label={s.rotate} onClick={rotate}>
              <RotateCw className="h-4 w-4" />
            </ToolButton>
            {is3d && (
              <ToolButton label={s.orbit} active={spin} onClick={() => setSpin((v) => !v)}>
                <Orbit className="h-4 w-4" />
              </ToolButton>
            )}
            <ToolButton label={s.physics} active={physics} onClick={() => setPhysics((p) => !p)}>
              <Waypoints className="h-4 w-4" />
            </ToolButton>
            <ToolButton label={s.labels} active={labels} onClick={() => setLabels((v) => !v)}>
              <Tags className="h-4 w-4" />
            </ToolButton>
          </div>

          <div className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-3 rounded-md bg-white/85 px-2 py-1 text-[11px] text-slate-600 shadow-sm backdrop-blur dark:bg-slate-900/80 dark:text-slate-300">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
              {s.regency}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-slate-400" />
              {s.city}
            </span>
            <span className="hidden sm:inline">{is3d ? s.hint3d : s.hint2d}</span>
          </div>

          {(hoverNode || hoverLink) && hover && (
            <div
              className="pointer-events-none absolute z-20 max-w-60 -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"
              style={{ left: hover.x, top: hover.y }}
            >
              {hoverNode ? (
                <>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{hoverNode.name}</div>
                  <div className="font-mono-num text-slate-500 dark:text-slate-400">
                    {flags.meta(risk.get(hoverNode.id)?.category).name} · {wbgtText(hoverNode.id)} · {hoverNode.elevation.toFixed(0)} m
                  </div>
                </>
              ) : (
                hoverLink && (
                  <>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {model.byId.get(hoverLink.src)?.name} – {model.byId.get(hoverLink.dst)?.name}
                    </div>
                    <div className="font-mono-num text-slate-500 dark:text-slate-400">
                      {s.weight} {fmtWeight(hoverLink.w)} · {linkMeta(hoverLink)}
                    </div>
                  </>
                )
              )}
            </div>
          )}
        </div>

        <aside className="flex max-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-3 py-2 dark:border-slate-800">
            <span className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">{selLink ? s.link : s.inspector}</span>
            {selection && (
              <div className="flex items-center">
                {selNode && (
                  <ToolButton label={s.center} onClick={() => focusNode(selNode.id)}>
                    <Crosshair className="h-4 w-4" />
                  </ToolButton>
                )}
                <ToolButton label={s.close} onClick={() => select(null)}>
                  <X className="h-4 w-4" />
                </ToolButton>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {selNode ? (
              <>
                <div className="flex items-start gap-2">
                  <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: colorOf(selNode.id) }} />
                  <div>
                    <h3 className="text-base leading-tight font-bold text-slate-900 dark:text-slate-100">{selNode.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selNode.is_city ? s.city : s.regency} · {flags.meta(risk.get(selNode.id)?.category).name}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <Metric label={s.wbgt} value={wbgtText(selNode.id)} />
                  <Metric label={s.elevation} value={`${selNode.elevation.toFixed(0)} m`} />
                  <Metric label={s.code} value={selNode.id} />
                  <Metric label={s.coords} value={`${selNode.lat.toFixed(2)}, ${selNode.lon.toFixed(2)}`} />
                  {EDGE_KINDS.map((k) => (
                    <Metric key={k} label={s.kinds[k]} value={String(model.neighbours[k].get(selNode.id)?.length ?? 0)} />
                  ))}
                </div>

                <h4 className="mt-4 mb-1 flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                  <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: EDGE_COLOR[kind] }} />
                  {s.neighbours} · {s.kinds[kind]}
                </h4>
                {(model.neighbours[kind].get(selNode.id) ?? []).map(({ node, link }) => (
                  <NodeRow key={link.key} name={node.name} color={colorOf(node.id)} meta={linkMeta(link)} onClick={() => focusNode(node.id)} />
                ))}
                {!model.neighbours[kind].get(selNode.id)?.length && <p className="px-2 text-xs text-slate-400">{s.noNeighbours}</p>}
              </>
            ) : selLink ? (
              <>
                <h3 className="text-base leading-tight font-bold text-slate-900 dark:text-slate-100">
                  {model.byId.get(selLink.src)?.name} – {model.byId.get(selLink.dst)?.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{s.kinds[selLink.kind]}</p>

                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <Metric label={s.weight} value={fmtWeight(selLink.w)} />
                  {selLink.km != null && <Metric label={s.distance} value={`${selLink.km} km`} />}
                  {selLink.diff_m != null && <Metric label={s.elevGap} value={`${selLink.diff_m} m`} />}
                  {selLink.rel && <Metric label={s.relation} value={relName(selLink.rel) ?? ""} />}
                </div>

                <h4 className="mt-4 mb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">{s.connects}</h4>
                {[selLink.src, selLink.dst].map((id) => (
                  <NodeRow key={id} name={model.byId.get(id)?.name ?? id} color={colorOf(id)} meta={wbgtText(id)} onClick={() => focusNode(id)} />
                ))}
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">{s.empty}</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
