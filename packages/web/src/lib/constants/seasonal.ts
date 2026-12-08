import type { SeasonalTheme } from "@magic-vault/shared";
import type { SeasonalGarland } from "@/lib/interfaces/seasonal";

export const SEASONAL_GARLAND_PIXEL_SIZE = 2;

export const SEASONAL_GARLAND_STRIP_CLASS = "pointer-events-none block w-full shrink-0 select-none print:hidden";

const SCALLOPED_WIRE_ROWS = ["kk........kk", "..kk....kk..", "....kkkk...."] as const;

const CHRISTMAS_SNOW_PALETTE = {
  W: "#e8f0fa",
  S: "#a8bfd9",
  k: "#4d5b4a",
  g: "#8a8f98",
  h: "#ffffff",
} as const;

const CHRISTMAS_BULB_COLORS = [
  { c: "#ef4444", d: "#991b1b" },
  { c: "#facc15", d: "#a16207" },
  { c: "#22c55e", d: "#15803d" },
  { c: "#3b82f6", d: "#1d4ed8" },
] as const;

const CHRISTMAS_DRIP_ROWS = [
  ["SWWS.SWWWS.S", "kk.S..S...kk"],
  [".SWWWS.SWWSW", "kk...S..S.kk"],
  ["WWS.SWWS.SWW", "kkS...S...kk"],
  ["S.SWWWS.SWWS", "kk..S....Skk"],
] as const;

const CHRISTMAS_GARLAND: SeasonalGarland = {
  segments: CHRISTMAS_DRIP_ROWS.map(([dripRow, wireRow], segmentIndex) => ({
    rows: [
      "WWWWWWWWWWWW",
      segmentIndex % 2 === 0 ? "WWWWSWWWWWWW" : "WWWWWWWWSWWW",
      dripRow,
      wireRow,
      "..kkkkkkkk..",
      ".....g......",
      "....hcc.....",
      "....ccd.....",
      "....cdd.....",
    ],
    palette: { ...CHRISTMAS_SNOW_PALETTE, ...CHRISTMAS_BULB_COLORS[segmentIndex] },
  })),
};

const NEW_YEAR_PALETTE = {
  Y: "#facc15",
  y: "#ca8a04",
  s: "#e5e7eb",
  k: "#6b6b7b",
} as const;

const NEW_YEAR_STAR_COLORS = [
  { a: "#facc15", A: "#fef08a" },
  { a: "#cbd5e1", A: "#ffffff" },
  { a: "#f59e0b", A: "#fde68a" },
  { a: "#c084fc", A: "#f3e8ff" },
] as const;

const NEW_YEAR_TINSEL_ROWS = [
  ["Y.y..Ys.y.Y.", "kk...y...Ykk"],
  [".yY.s..Yy..y", "kk.y...Y..kk"],
  ["Y..yY.y..sY.", "kk..Y..y..kk"],
  ["s.Y..yY.Y..y", "kkY....s..kk"],
] as const;

const NEW_YEAR_GARLAND: SeasonalGarland = {
  segments: NEW_YEAR_TINSEL_ROWS.map(([sparkleRow, wireRow], segmentIndex) => ({
    rows: [
      "YyYyYyYyYyYy",
      segmentIndex % 2 === 0 ? "yYsYyYyYyYsY" : "yYyYsYyYyYyY",
      sparkleRow,
      wireRow,
      "..kkkkkkkk..",
      ".....a......",
      "...aaAaa....",
      "....aaa.....",
      "....a.a.....",
    ],
    palette: { ...NEW_YEAR_PALETTE, ...NEW_YEAR_STAR_COLORS[segmentIndex] },
  })),
};

const LUNAR_NEW_YEAR_PALETTE = {
  k: "#991b1b",
  y: "#eab308",
  Y: "#fde047",
  d: "#a16207",
  r: "#dc2626",
  R: "#f87171",
  D: "#7f1d1d",
} as const;

const LUNAR_NEW_YEAR_LANTERN_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  "....yyy.....",
  "...rrrrr....",
  "...rRrrD....",
  "...rrrrD....",
  "....yyy.....",
  ".....y......",
] as const;

const LUNAR_NEW_YEAR_GARLAND: SeasonalGarland = {
  segments: [
    { rows: LUNAR_NEW_YEAR_LANTERN_ROWS, palette: LUNAR_NEW_YEAR_PALETTE },
    {
      rows: [
        ...SCALLOPED_WIRE_ROWS,
        ".....k......",
        "....yyy.....",
        "...yYyyd....",
        "...yy.yd....",
        "...yyydd....",
        "....ddd.....",
      ],
      palette: LUNAR_NEW_YEAR_PALETTE,
    },
    { rows: LUNAR_NEW_YEAR_LANTERN_ROWS, palette: { ...LUNAR_NEW_YEAR_PALETTE, r: "#ef4444", R: "#fca5a5" } },
    { rows: LUNAR_NEW_YEAR_LANTERN_ROWS, palette: { ...LUNAR_NEW_YEAR_PALETTE, r: "#b91c1c", R: "#ef4444" } },
  ],
};

const HEART_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  ".....k......",
  "..hhhkhhh...",
  "..hHhhhhh...",
  "...hhhhh....",
  "....hhh.....",
  ".....h......",
] as const;

const VALENTINES_GARLAND: SeasonalGarland = {
  segments: [
    { rows: HEART_ROWS, palette: { k: "#be185d", h: "#e11d48", H: "#fda4af" } },
    { rows: HEART_ROWS, palette: { k: "#be185d", h: "#ec4899", H: "#fbcfe8" } },
    { rows: HEART_ROWS, palette: { k: "#be185d", h: "#f9a8d4", H: "#ffffff" } },
    { rows: HEART_ROWS, palette: { k: "#be185d", h: "#be123c", H: "#fb7185" } },
  ],
};

const SHAMROCK_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  "....ggg.....",
  "....gGg.....",
  "..gg.g.gg...",
  "..gGgggGg...",
  "..gggsggg...",
  ".....s......",
] as const;

const ST_PATRICKS_PALETTE = {
  k: "#166534",
  s: "#14532d",
  y: "#eab308",
  Y: "#fef08a",
  d: "#a16207",
} as const;

const ST_PATRICKS_GARLAND: SeasonalGarland = {
  segments: [
    { rows: SHAMROCK_ROWS, palette: { ...ST_PATRICKS_PALETTE, g: "#16a34a", G: "#4ade80" } },
    { rows: SHAMROCK_ROWS, palette: { ...ST_PATRICKS_PALETTE, g: "#22c55e", G: "#86efac" } },
    {
      rows: [
        ...SCALLOPED_WIRE_ROWS,
        ".....k......",
        "....yyy.....",
        "...yYYyy....",
        "...yYyyd....",
        "...yyydd....",
        "....ddd.....",
      ],
      palette: ST_PATRICKS_PALETTE,
    },
    { rows: SHAMROCK_ROWS, palette: { ...ST_PATRICKS_PALETTE, g: "#15803d", G: "#22c55e" } },
  ],
};

const EASTER_EGG_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  ".....k......",
  "....eee.....",
  "...eEeee....",
  "...ppppp....",
  "...eeeee....",
  "....eee.....",
] as const;

const EASTER_GARLAND: SeasonalGarland = {
  segments: [
    { rows: EASTER_EGG_ROWS, palette: { k: "#84a46b", e: "#f9a8d4", E: "#fdf2f8", p: "#60a5fa" } },
    { rows: EASTER_EGG_ROWS, palette: { k: "#84a46b", e: "#93c5fd", E: "#eff6ff", p: "#facc15" } },
    { rows: EASTER_EGG_ROWS, palette: { k: "#84a46b", e: "#fde047", E: "#fefce8", p: "#c084fc" } },
    { rows: EASTER_EGG_ROWS, palette: { k: "#84a46b", e: "#86efac", E: "#f0fdf4", p: "#f472b6" } },
  ],
};

const PENNANT_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  "...ooooo....",
  "...ofFfo....",
  "....ofo.....",
  "....ofo.....",
  ".....o......",
  "............",
] as const;

const INDEPENDENCE_DAY_GARLAND: SeasonalGarland = {
  segments: [
    { rows: PENNANT_ROWS, palette: { k: "#64748b", o: "#dc2626", f: "#dc2626", F: "#dc2626" } },
    { rows: PENNANT_ROWS, palette: { k: "#64748b", o: "#94a3b8", f: "#f8fafc", F: "#f8fafc" } },
    { rows: PENNANT_ROWS, palette: { k: "#64748b", o: "#1d4ed8", f: "#1d4ed8", F: "#ffffff" } },
  ],
};

const BIRTHDAY_PRESENT_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  ".....k......",
  "....bbb..c..",
  "...ppbpp....",
  "c..ppbpp....",
  "...ppbpp..c.",
  "...ddbdd....",
] as const;

const BIRTHDAY_GARLAND: SeasonalGarland = {
  segments: [
    { rows: BIRTHDAY_PRESENT_ROWS, palette: { k: "#94a3b8", p: "#ec4899", d: "#be185d", b: "#facc15", c: "#38bdf8" } },
    { rows: BIRTHDAY_PRESENT_ROWS, palette: { k: "#94a3b8", p: "#3b82f6", d: "#1d4ed8", b: "#f8fafc", c: "#facc15" } },
    { rows: BIRTHDAY_PRESENT_ROWS, palette: { k: "#94a3b8", p: "#22c55e", d: "#15803d", b: "#ef4444", c: "#c084fc" } },
    { rows: BIRTHDAY_PRESENT_ROWS, palette: { k: "#94a3b8", p: "#a855f7", d: "#7e22ce", b: "#fbbf24", c: "#f472b6" } },
  ],
};

const HALLOWEEN_PALETTE = {
  k: "#6b4a88",
  g: "#4d7c0f",
  o: "#f97316",
  O: "#c2410c",
  e: "#3b1a05",
  t: "#9ca3af",
  b: "#6d4a91",
  l: "#9a7bbd",
  r: "#f97316",
} as const;

const HALLOWEEN_PUMPKIN_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  ".....g......",
  "....oOo.....",
  "...ooOoo....",
  "...oeOeo....",
  "...oeeeo....",
  "....ooo.....",
] as const;

const HALLOWEEN_GARLAND: SeasonalGarland = {
  segments: [
    { rows: HALLOWEEN_PUMPKIN_ROWS, palette: HALLOWEEN_PALETTE },
    {
      rows: [
        ...SCALLOPED_WIRE_ROWS,
        ".....t......",
        ".....t......",
        "...l.b.l....",
        "....bbb.....",
        "...lrbrl....",
        "....l.l.....",
      ],
      palette: HALLOWEEN_PALETTE,
    },
    { rows: HALLOWEEN_PUMPKIN_ROWS, palette: { ...HALLOWEEN_PALETTE, o: "#fb923c", O: "#ea580c" } },
    {
      rows: [
        ...SCALLOPED_WIRE_ROWS,
        "............",
        ".b..b.b..b..",
        ".bb.brb.bb..",
        ".bbbbbbbbb..",
        "..b.bbb.b...",
        "............",
      ],
      palette: HALLOWEEN_PALETTE,
    },
  ],
};

const THANKSGIVING_PALETTE = {
  k: "#7a4a22",
  s: "#5b3714",
  c: "#7c4a1e",
  a: "#c08040",
  A: "#e0a868",
} as const;

const THANKSGIVING_LEAF_ROWS = [
  ...SCALLOPED_WIRE_ROWS,
  ".....s......",
  "...l.l.l....",
  "..lllLlll...",
  "...llLll....",
  "....lLl.....",
  ".....L......",
] as const;

const THANKSGIVING_LEAF_COLORS = [
  { l: "#dc2626", L: "#7f1d1d" },
  { l: "#f97316", L: "#9a3412" },
  { l: "#facc15", L: "#a16207" },
] as const;

const THANKSGIVING_GARLAND: SeasonalGarland = {
  segments: [
    { rows: THANKSGIVING_LEAF_ROWS, palette: { ...THANKSGIVING_PALETTE, ...THANKSGIVING_LEAF_COLORS[0] } },
    { rows: THANKSGIVING_LEAF_ROWS, palette: { ...THANKSGIVING_PALETTE, ...THANKSGIVING_LEAF_COLORS[1] } },
    {
      rows: [
        ...SCALLOPED_WIRE_ROWS,
        ".....s......",
        "....ccc.....",
        "...ccccc....",
        "...aaAaa....",
        "....aAa.....",
        ".....a......",
      ],
      palette: THANKSGIVING_PALETTE,
    },
    { rows: THANKSGIVING_LEAF_ROWS, palette: { ...THANKSGIVING_PALETTE, ...THANKSGIVING_LEAF_COLORS[2] } },
  ],
};

export const SEASONAL_GARLANDS: Record<SeasonalTheme, SeasonalGarland> = {
  newYear: NEW_YEAR_GARLAND,
  lunarNewYear: LUNAR_NEW_YEAR_GARLAND,
  valentines: VALENTINES_GARLAND,
  stPatricks: ST_PATRICKS_GARLAND,
  easter: EASTER_GARLAND,
  independenceDay: INDEPENDENCE_DAY_GARLAND,
  birthday: BIRTHDAY_GARLAND,
  halloween: HALLOWEEN_GARLAND,
  thanksgiving: THANKSGIVING_GARLAND,
  christmas: CHRISTMAS_GARLAND,
};

export const SEASONAL_DECOR_PREFERENCE_LABEL_KEYS = {
  auto: "seasonalDecor.options.auto",
  off: "seasonalDecor.options.off",
  newYear: "common:seasonalThemes.newYear",
  lunarNewYear: "common:seasonalThemes.lunarNewYear",
  valentines: "common:seasonalThemes.valentines",
  stPatricks: "common:seasonalThemes.stPatricks",
  easter: "common:seasonalThemes.easter",
  independenceDay: "common:seasonalThemes.independenceDay",
  birthday: "common:seasonalThemes.birthday",
  halloween: "common:seasonalThemes.halloween",
  thanksgiving: "common:seasonalThemes.thanksgiving",
  christmas: "common:seasonalThemes.christmas",
} as const;
