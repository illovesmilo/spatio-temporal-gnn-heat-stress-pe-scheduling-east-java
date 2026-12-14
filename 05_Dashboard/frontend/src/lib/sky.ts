export type SkyId = "neutral" | "Green" | "Yellow" | "Red" | "Black";
export type ParticleKind = "mote" | "dust";

export interface Sky {
  mood: string;
  accent: string;
  sun: { color: string; size: number; glow: number };
  rays: number;
  clouds: number;
  particles: { kind: ParticleKind; count: number };
}

export const SKIES: Record<SkyId, Sky> = {
  neutral: {
    mood: "",
    accent: "rgba(47, 93, 168, 0.08)",
    sun: { color: "#fde68a", size: 70, glow: 0.25 },
    rays: 0,
    clouds: 0.5,
    particles: { kind: "mote", count: 10 },
  },
  Green: {
    mood: "Aman",
    accent: "rgba(56, 152, 236, 0.12)",
    sun: { color: "#fff1a8", size: 84, glow: 0.45 },
    rays: 0.12,
    clouds: 1,
    particles: { kind: "mote", count: 22 },
  },
  Yellow: {
    mood: "Hangat",
    accent: "rgba(245, 166, 35, 0.15)",
    sun: { color: "#ffd24a", size: 110, glow: 0.7 },
    rays: 0.28,
    clouds: 0.45,
    particles: { kind: "dust", count: 34 },
  },
  Red: {
    mood: "Panas",
    accent: "rgba(240, 100, 46, 0.14)",
    sun: { color: "#ffab38", size: 130, glow: 0.8 },
    rays: 0.32,
    clouds: 0.12,
    particles: { kind: "dust", count: 38 },
  },
  Black: {
    mood: "Panas ekstrem",
    accent: "rgba(220, 38, 38, 0.15)",
    sun: { color: "#ff7a2a", size: 150, glow: 0.9 },
    rays: 0.32,
    clouds: 0,
    particles: { kind: "dust", count: 42 },
  },
};

export const skyIdOf = (category?: string | null): SkyId =>
  category && category in SKIES ? (category as SkyId) : "neutral";
