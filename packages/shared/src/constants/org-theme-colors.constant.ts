import type { OrgThemeColor } from "../interfaces/org-theme-color.interface";

export const ORG_THEME_COLORS: readonly OrgThemeColor[] = [
  { name: "Red", value: "#dc2626", fg: "#ffffff" },
  { name: "Orange", value: "#c2410c", fg: "#ffffff" },
  { name: "Amber", value: "#f59e0b", fg: "#1c1917" },
  { name: "Yellow", value: "#eab308", fg: "#1c1917" },
  { name: "Lime", value: "#84cc16", fg: "#1c1917" },
  { name: "Green", value: "#15803d", fg: "#ffffff" },
  { name: "Emerald", value: "#047857", fg: "#ffffff" },
  { name: "Teal", value: "#0f766e", fg: "#ffffff" },
  { name: "Cyan", value: "#0e7490", fg: "#ffffff" },
  { name: "Sky", value: "#0369a1", fg: "#ffffff" },
  { name: "Blue", value: "#2563eb", fg: "#ffffff" },
  { name: "Indigo", value: "#6366f1", fg: "#ffffff" },
  { name: "Violet", value: "#7c3aed", fg: "#ffffff" },
  { name: "Purple", value: "#9333ea", fg: "#ffffff" },
  { name: "Fuchsia", value: "#c026d3", fg: "#ffffff" },
  { name: "Pink", value: "#be185d", fg: "#ffffff" },
  { name: "Rose", value: "#e11d48", fg: "#ffffff" },
];

export const DEFAULT_PRIMARY_COLOR_VALUE = "#6366f1";

export const DEFAULT_PRIMARY_COLOR_MIN_CONTRAST_RATIO = 4.4;

export const LIGHT_PRIMARY_TEXT_MAX_OKLAB_LIGHTNESS = 0.48;

export const MIN_TEXT_CONTRAST_RATIO = 4.5;
