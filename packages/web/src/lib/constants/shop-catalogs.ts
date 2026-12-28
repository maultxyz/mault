import type { TableSkeletonColumn } from "@/lib/interfaces/skeletons";

export const SHOP_CATALOGS_SKELETON_COLUMNS: readonly TableSkeletonColumn[] = [
  { barClassName: "w-32", className: "flex-[2]" },
  { barClassName: "w-16" },
  { barClassName: "w-28" },
  { barClassName: "w-28" },
  { barClassName: "w-24", alignsEnd: true },
];

export const SHOP_CATALOG_LINK_CLASS =
  "rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const SHOP_LOGO_PREVIEW_CLASSES = {
  light: "bg-white text-black/60",
  dark: "bg-black text-white/70",
} as const;
