import type { WrappedStorySlide } from "../interfaces/scan-session-recap.interface";

export const SCAN_SESSION_IDLE_GAP_MS = 60_000;

export const SCAN_SESSION_PACE_MIN_SCANS = 5;

export const SCAN_SESSION_TOP_CARDS_LIMIT = 3;

export const WRAPPED_SLIDE_DURATION_MS = 5000;

export const WRAPPED_RARITY_ROWS_MAX = 5;

export const WRAPPED_PACE_FAST_CARDS_PER_HOUR = 150;

export const WRAPPED_PACE_MEDIUM_CARDS_PER_HOUR = 50;

export const WRAPPED_SLIDE_MESH: Record<WrappedStorySlide["type"], { base: string; colors: string[] }> = {
  intro: {
    base: "#2e1065",
    colors: ["#f0abfc", "#a855f7", "#4f46e5", "#e879f9"],
  },
  total: {
    base: "#172554",
    colors: ["#38bdf8", "#2563eb", "#4338ca", "#22d3ee"],
  },
  unique: {
    base: "#022c22",
    colors: ["#34d399", "#0d9488", "#0e7490", "#4ade80"],
  },
  set: {
    base: "#431407",
    colors: ["#fbbf24", "#ea580c", "#dc2626", "#fb923c"],
  },
  rarity: {
    base: "#4a0519",
    colors: ["#fb7185", "#db2777", "#a21caf", "#f9a8d4"],
  },
  color: {
    base: "#2e1065",
    colors: ["#c4b5fd", "#9333ea", "#a21caf", "#818cf8"],
  },
  mvp: {
    base: "#451a03",
    colors: ["#fde047", "#f59e0b", "#ea580c", "#fbbf24"],
  },
  value: {
    base: "#022c22",
    colors: ["#86efac", "#059669", "#0f766e", "#a3e635"],
  },
  speed: {
    base: "#450a0a",
    colors: ["#fca5a5", "#e11d48", "#ea580c", "#fbbf24"],
  },
};
