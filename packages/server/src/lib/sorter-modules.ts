import { clampSorterMaxModules } from "@magic-vault/shared";

export function sorterMaxModules(): number {
  const configured = process.env.SORTER_MAX_MODULES?.trim();
  return clampSorterMaxModules(configured ? Number(configured) : null);
}
