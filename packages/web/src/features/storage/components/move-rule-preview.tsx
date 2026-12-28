import { CardThumbnail } from "@/components/card-thumbnail";
import { Skeleton } from "@/components/ui/skeleton";
import type { MoveRulePreviewProps } from "@/lib/interfaces/storage";
import { RULE_PREVIEW_EXAMPLE_CARDS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function MoveRulePreview({
  cards,
  total,
  isLoading,
  isError,
  isForExport = false,
}: MoveRulePreviewProps) {
  const { t } = useTranslation("storage");

  if (isLoading) {
    return (
      <div role="status" aria-busy="true" className="flex flex-col gap-1.5">
        <span className="sr-only">{t("a11y.loading", { ns: "common" })}</span>
        <Skeleton className="h-3.5 w-56" />
        <Skeleton className="h-11 w-48" />
      </div>
    );
  }

  const examples = cards.slice(0, RULE_PREVIEW_EXAMPLE_CARDS);
  const previewKey = isForExport ? "exportRules.preview" : "moveRules.preview";
  const remaining = cards.length - examples.length;

  return (
    <section
      aria-label={t("moveRules.preview.title")}
      className="flex flex-col gap-1.5 rounded-lg bg-foreground/6 p-2.5"
    >
      <p role="status" className="text-xs">
        {total === 0
          ? t(isError ? "moveRules.preview.loadFailed" : "moveRules.preview.noCards")
          : cards.length === 0
            ? t(`${previewKey}.none`, { total })
            : t(`${previewKey}.landsHere`, { count: cards.length, total })}
      </p>
      {examples.length > 0 && (
        <ul className="flex flex-wrap items-center gap-1.5">
          {examples.map(({ scanId, card }) => (
            <li key={scanId} title={card.name}>
              <CardThumbnail image={card.image} previewName={card.name} />
              <span className="sr-only">{card.name}</span>
            </li>
          ))}
          {remaining > 0 && (
            <li className="text-xs text-foreground/70">
              {t("moveRules.preview.more", { count: remaining })}
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
