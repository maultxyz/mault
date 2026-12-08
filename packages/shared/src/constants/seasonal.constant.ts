import type {
  PixelSprite,
  ScanGiftRevealTheme,
  SeasonalHoliday,
  SeasonalTheme,
} from "../interfaces/seasonal.interface";

export const SEASONAL_THEMES = [
  "newYear",
  "lunarNewYear",
  "valentines",
  "stPatricks",
  "easter",
  "independenceDay",
  "birthday",
  "halloween",
  "thanksgiving",
  "christmas",
] as const;

export const SEASONAL_DECOR_STORAGE_KEY = "magic-vault:seasonal-decor";

export const SEASONAL_DECOR_PREFERENCES = ["auto", "off", ...SEASONAL_THEMES] as const;

export const DEFAULT_SEASONAL_DECOR_PREFERENCE = "auto";

export const SEASONAL_HOLIDAYS: readonly SeasonalHoliday[] = [
  { theme: "newYear", date: { kind: "fixed", monthIndex: 0, day: 1 }, daysBefore: 5, daysAfter: 6 },
  { theme: "lunarNewYear", date: { kind: "lunarNewYear" }, daysBefore: 7, daysAfter: 14 },
  { theme: "valentines", date: { kind: "fixed", monthIndex: 1, day: 14 }, daysBefore: 13, daysAfter: 0 },
  { theme: "stPatricks", date: { kind: "fixed", monthIndex: 2, day: 17 }, daysBefore: 16, daysAfter: 0 },
  { theme: "easter", date: { kind: "easter" }, daysBefore: 14, daysAfter: 1 },
  { theme: "independenceDay", date: { kind: "fixed", monthIndex: 6, day: 4 }, daysBefore: 6, daysAfter: 1 },
  { theme: "birthday", date: { kind: "fixed", monthIndex: 8, day: 15 }, daysBefore: 14, daysAfter: 15 },
  { theme: "halloween", date: { kind: "fixed", monthIndex: 9, day: 31 }, daysBefore: 30, daysAfter: 0 },
  { theme: "thanksgiving", date: { kind: "fourthThursdayOfNovember" }, daysBefore: 27, daysAfter: 4 },
  { theme: "christmas", date: { kind: "fixed", monthIndex: 11, day: 25 }, daysBefore: 24, daysAfter: 1 },
];

export const LUNAR_NEW_YEAR_DATES: Readonly<Record<number, readonly [monthIndex: number, day: number]>> = {
  2025: [0, 29],
  2026: [1, 17],
  2027: [1, 6],
  2028: [0, 26],
  2029: [1, 13],
  2030: [1, 3],
  2031: [0, 23],
  2032: [1, 11],
  2033: [0, 31],
  2034: [1, 19],
  2035: [1, 8],
  2036: [0, 28],
  2037: [1, 15],
  2038: [1, 4],
  2039: [0, 24],
  2040: [1, 12],
};

export const SEASONAL_ACCENT_SPRITES: Record<SeasonalTheme, PixelSprite> = {
  newYear: {
    rows: ["...y...", "..yyy..", "yyyYyyy", ".yyYyy.", "..yyy..", ".yy.yy.", ".y...y."],
    palette: { y: "#facc15", Y: "#fef08a" },
  },
  lunarNewYear: {
    rows: ["..yyy..", ".rrrrr.", "rRrrrrD", "rRrrrrD", ".rrrrr.", "..yyy..", "...y..."],
    palette: { y: "#eab308", r: "#dc2626", R: "#f87171", D: "#7f1d1d" },
  },
  valentines: {
    rows: [".......", ".hh.hh.", "hHhhhhh", "hhhhhhh", ".hhhhh.", "..hhh..", "...h..."],
    palette: { h: "#e11d48", H: "#fda4af" },
  },
  stPatricks: {
    rows: ["..ggg..", "..gGg..", "gg.g.gg", "gGgggGg", "gggsggg", "...s...", "..s...."],
    palette: { g: "#16a34a", G: "#4ade80", s: "#14532d" },
  },
  easter: {
    rows: ["..eee..", ".eEeee.", ".eeeee.", "ppppppp", "eeeeeee", ".eeeee.", "..eee.."],
    palette: { e: "#f9a8d4", E: "#fdf2f8", p: "#60a5fa" },
  },
  independenceDay: {
    rows: ["...r...", ".b.r.b.", "..bwb..", "rrwwwrr", "..bwb..", ".b.r.b.", "...r..."],
    palette: { r: "#dc2626", b: "#2563eb", w: "#facc15" },
  },
  birthday: {
    rows: [".bb.bb.", "..bbb..", "pppbppp", "bbbbbbb", "pppbppp", "pppbppp", "dddbddd"],
    palette: { p: "#ec4899", d: "#be185d", b: "#facc15" },
  },
  halloween: {
    rows: ["...g...", ".ooOoo.", "oeoOoeo", "ooooooo", "oeeeeeo", ".ooooo.", "......."],
    palette: { g: "#4d7c0f", o: "#f97316", O: "#c2410c", e: "#3b1a05" },
  },
  thanksgiving: {
    rows: ["...l...", ".l.l.l.", ".lllll.", "lllLlll", ".llLll.", "...L...", "...s..."],
    palette: { l: "#f97316", L: "#9a3412", s: "#5b3714" },
  },
  christmas: {
    rows: ["...y...", "..gGg..", ".grgGg.", "..gGg..", ".gGgbg.", "gggGgrg", "...t..."],
    palette: { y: "#facc15", g: "#22c55e", G: "#15803d", r: "#ef4444", b: "#3b82f6", t: "#7c4a1e" },
  },
};

const BOW_ROWS = [
  ".yyy...yyy.",
  "yYYYy.yYYYy",
  "yY..yyy..Yy",
  "yYY.yDy.YYy",
  ".yyyyyyyyy.",
  "...yy.yy...",
  "..yy...yy..",
] as const;

export const SCAN_GIFT_REVEAL_ZIGZAG_TEETH = 8;

export const SCAN_GIFT_REVEAL_ZIGZAG_DEPTH = 0.06;

export const SCAN_GIFT_REVEAL_THEMES: Record<SeasonalTheme, ScanGiftRevealTheme> = {
  newYear: {
    paper: {
      rows: ["yyyyyyyy", "yYyyyyyy", "yyyyywyy", "yyyyyyyy", "yyyYyyyy", "ywyyyyyy", "yyyyyyYy", "yyyyyyyy"],
      palette: { y: "#eab308", Y: "#fde047", w: "#ffffff" },
    },
    ribbon: { color: "#e5e7eb", shade: "#9ca3af" },
    topper: SEASONAL_ACCENT_SPRITES.newYear,
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.newYear,
    accent: "#fde047",
  },
  lunarNewYear: {
    paper: {
      rows: ["rrrrrrrr", "rrryrrrr", "rryyyrrr", "rrryrrrr", "rrrrrrrr", "rrrrrrry", "yrrrrryy", "rrrrrrry"],
      palette: { r: "#dc2626", y: "#facc15" },
    },
    ribbon: null,
    topper: {
      rows: ["..yyy..", ".yYyyd.", "yYyyyyd", "yyy.yyd", "yyyyyyd", ".yyydd.", "..ddd.."],
      palette: { y: "#facc15", Y: "#fef08a", d: "#ca8a04" },
    },
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.lunarNewYear,
    accent: "#fcd34d",
  },
  valentines: {
    paper: {
      rows: ["pppppppp", "phphpppp", "phhhpppp", "pphppppp", "pppppppp", "pppphphp", "pppphhhp", "ppppphpp"],
      palette: { p: "#fbcfe8", h: "#e11d48" },
    },
    ribbon: { color: "#e11d48", shade: "#9f1239" },
    topper: SEASONAL_ACCENT_SPRITES.valentines,
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.valentines,
    accent: "#fda4af",
  },
  stPatricks: {
    paper: {
      rows: ["gggGgggG", "gggGgggG", "gggGgggG", "GGGyGGGy", "gggGgggG", "gggGgggG", "gggGgggG", "GGGyGGGy"],
      palette: { g: "#16a34a", G: "#15803d", y: "#facc15" },
    },
    ribbon: { color: "#facc15", shade: "#ca8a04" },
    topper: SEASONAL_ACCENT_SPRITES.stPatricks,
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.stPatricks,
    accent: "#86efac",
  },
  easter: {
    paper: {
      rows: ["bbbbbbbb", "bbbbbbbb", "ybbbybbb", "bybybyby", "bbybbbyb", "bbbbbbbb", "bbpbbbbp", "bbbbbbbb"],
      palette: { b: "#93c5fd", y: "#fde047", p: "#f9a8d4" },
    },
    ribbon: null,
    topper: {
      rows: ["..yyy..", ".yyyey.", ".yyyyoo", "yyyyyy.", ".yyyyy.", "..o.o.."],
      palette: { y: "#facc15", e: "#1f2937", o: "#f97316" },
    },
    topperPlacement: "top",
    seam: "zigzag",
    sparkle: SEASONAL_ACCENT_SPRITES.easter,
    accent: "#fde68a",
  },
  independenceDay: {
    paper: {
      rows: ["bbbbbbbb", "bbwbbbbb", "bwwwbbbb", "bbwbbbbb", "bbbbbbbb", "bbbbbbwb", "bbbbbwww", "bbbbbbwb"],
      palette: { b: "#1d4ed8", w: "#ffffff" },
    },
    ribbon: { color: "#dc2626", shade: "#991b1b" },
    topper: SEASONAL_ACCENT_SPRITES.independenceDay,
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.independenceDay,
    accent: "#93c5fd",
  },
  birthday: {
    paper: {
      rows: ["pppppppp", "pbpppppp", "pppppypp", "pppppppp", "ppgppppp", "pppppppb", "pppypppp", "pppppppp"],
      palette: { p: "#f472b6", b: "#38bdf8", y: "#facc15", g: "#4ade80" },
    },
    ribbon: { color: "#38bdf8", shade: "#0284c7" },
    topper: { rows: BOW_ROWS, palette: { y: "#38bdf8", Y: "#bae6fd", D: "#0284c7" } },
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.birthday,
    accent: "#7dd3fc",
  },
  halloween: {
    paper: {
      rows: ["ooOooooO", "ooOooooO", "hoOooooO", "ooOoohoO", "ooOooooO", "ooOooooO", "ooOhoooO", "ooOooooO"],
      palette: { o: "#f97316", O: "#c2410c", h: "#fb923c" },
    },
    ribbon: null,
    topper: {
      rows: ["....s..", "...ss..", "..sslll", "..ss.ll", "..ss..."],
      palette: { s: "#4d7c0f", l: "#65a30d" },
    },
    topperPlacement: "top",
    seam: "zigzag",
    sparkle: SEASONAL_ACCENT_SPRITES.halloween,
    accent: "#fb923c",
  },
  thanksgiving: {
    paper: {
      rows: ["cccccccc", "cfffcfff", "cfffcfff", "cfffcfff", "cccccccc", "cfffcfff", "cfffcfff", "cfffcfff"],
      palette: { c: "#e0a868", f: "#9a3412" },
    },
    ribbon: null,
    topper: SEASONAL_ACCENT_SPRITES.thanksgiving,
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.thanksgiving,
    accent: "#fbbf24",
  },
  christmas: {
    paper: {
      rows: ["rrrrrrRR", "rrrrrRRr", "rrrrRRrr", "rrrRRrrr", "rrRRrrrr", "rRRrrrrr", "RRrrrrrr", "Rrrrrrrr"],
      palette: { r: "#c0283b", R: "#8f1b2b" },
    },
    ribbon: { color: "#f2c14e", shade: "#c99a2e" },
    topper: { rows: BOW_ROWS, palette: { y: "#f2c14e", Y: "#fde68a", D: "#c99a2e" } },
    topperPlacement: "center",
    seam: "straight",
    sparkle: SEASONAL_ACCENT_SPRITES.newYear,
    accent: "#f2c14e",
  },
};
