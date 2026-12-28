import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import type { CollectionLanguagesProps } from "@/lib/interfaces/collections";
import { cn } from "@/lib/utils";
import { matchLanguageNames, matchLanguagesSummary } from "@magic-vault/shared";
import { IconLanguage } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CollectionLanguages({ collection, className }: CollectionLanguagesProps) {
  const { t } = useTranslation("collections");
  const isEnabled = useFeatureFlag("collectionMatchLanguages");
  if (!isEnabled || !collection.game) return null;
  const everyLanguage = t("page.everyLanguage");
  const label = t("page.scansForLanguages", {
    languages: matchLanguageNames(collection, everyLanguage),
  });
  return (
    <span
      title={label}
      className={cn("flex min-w-0 items-center gap-1 text-xs font-normal text-foreground/70", className)}
    >
      <IconLanguage aria-hidden="true" className="size-3.5 shrink-0" />
      <span aria-hidden="true" className="truncate">
        {matchLanguagesSummary(collection, everyLanguage)}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
