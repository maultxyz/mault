import { CardThumbnail } from "@/components/card-thumbnail";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SortTestResult } from "@/features/bins/components/sort-test-result";
import { RULE_PREVIEW_HOVER_DELAY_MS } from "@/lib/constants/bins";
import { Skeleton } from "@/components/ui/skeleton";
import { useRulePreview } from "@/features/bins/api/use-rule-preview";
import type { BinMatchPreviewProps } from "@/lib/interfaces/bins";
import { RULE_PREVIEW_EXAMPLE_CARDS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function BinMatchPreview({ binNumber }: BinMatchPreviewProps) {
  const { t } = useTranslation("bins");
  const preview = useRulePreview();

  if (preview.isLoading) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-1.5">
        <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
        <Skeleton className="h-3.5 w-56" />
        <Skeleton className="h-11 w-48" />
      </div>
    );
  }

  const total = preview.cards.length;
  const landing = preview.cards.filter((card) => card.binNumber === binNumber);
  const examples = landing.slice(0, RULE_PREVIEW_EXAMPLE_CARDS);
  const remaining = landing.length - examples.length;

  return (
    <section
      aria-label={t("ruleBuilder.preview.title")}
      className="flex flex-col gap-1.5 rounded-lg bg-foreground/6 p-2.5"
    >
      <p role="status" className="text-xs">
        {preview.isError
          ? t("ruleBuilder.preview.loadFailed")
          : total === 0
            ? t("ruleBuilder.preview.noCards")
            : landing.length === 0
              ? t("ruleBuilder.preview.none", { total })
              : t("ruleBuilder.preview.landsHere", {
                  count: landing.length,
                  total,
                })}
      </p>
      {examples.length > 0 && (
        <ul className="flex flex-wrap items-center gap-1.5">
          {examples.map((card) => (
            <li key={card.scanId}>
              <Popover>
                <PopoverTrigger
                  openOnHover
                  delay={RULE_PREVIEW_HOVER_DELAY_MS}
                  aria-label={t("ruleBuilder.preview.why", { name: card.name })}
                  className="block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CardThumbnail image={card.image} />
                </PopoverTrigger>
                <PopoverContent
                  aria-label={t("ruleBuilder.preview.why", { name: card.name })}
                  align="start"
                  className="max-h-[70dvh] w-[28rem] max-w-[90vw] overflow-y-auto"
                >
                  <SortTestResult
                    card={card.card}
                    isFoil={card.isFoil}
                    foilType={card.foilType}
                    isCardInCollection
                    unsavedRules={preview}
                  />
                </PopoverContent>
              </Popover>
            </li>
          ))}
          {remaining > 0 && (
            <li className="text-xs text-foreground/70">
              {t("ruleBuilder.preview.more", { count: remaining })}
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
