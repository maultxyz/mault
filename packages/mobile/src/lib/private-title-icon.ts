import type { TFunction } from "i18next";
import type { TitleIcon } from "@/lib/interfaces/ui";

export function privateTitleIcon(holder: { isPrivate?: boolean } | null | undefined, t: TFunction): TitleIcon | undefined {
  return holder?.isPrivate ? { name: "lock", accessibilityLabel: t("collections.private") } : undefined;
}
