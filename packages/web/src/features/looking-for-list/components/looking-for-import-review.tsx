import { Callout } from "@/components/callout";
import { CardImage } from "@/components/card-image";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import type { LookingForImportReviewProps } from "@/lib/interfaces/looking-for-list";
import { lookingForCardKey, lookingForCardSubtitle } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function LookingForImportReview({ preview }: LookingForImportReviewProps) {
  const { t } = useTranslation("cards");
  if (preview.isError) {
    return (
      <LoadErrorCallout
        message={t("lookingFor.import.previewFailed")}
        onRetry={() => void preview.refetch()}
      />
    );
  }
  if (!preview.data) {
    return (
      <SkeletonStatus>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-40 rounded-sm" />
          <Skeleton className="h-64 w-full rounded-card" />
        </div>
      </SkeletonStatus>
    );
  }
  const { newCardCount, alreadyListedCount, unmatchedRowCount, unmatchedRows, newCards } =
    preview.data;
  const hiddenCardCount = newCardCount - newCards.length;

  return (
    <div className="flex flex-col gap-4 md:gap-3">
      <div role="status" className="flex flex-col gap-0.5">
        <p className="text-sm font-medium">
          {t("lookingFor.import.ready", { count: newCardCount })}
        </p>
        {alreadyListedCount > 0 && (
          <p className="text-sm text-foreground/70">
            {t("lookingFor.import.alreadyListed", { count: alreadyListedCount })}
          </p>
        )}
      </div>
      {unmatchedRowCount > 0 && (
        <Callout
          variant="warning"
          title={t("lookingFor.import.unmatchedTitle", { count: unmatchedRowCount })}
        >
          <ul className="mt-1 flex max-h-48 flex-col gap-0.5 overflow-y-auto">
            {unmatchedRows.map((row) => (
              <li key={row.lineNumber}>
                {[row.name, row.setCode, row.collectorNumber].filter(Boolean).join(" · ")}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      {newCards.length > 0 && (
        <ul
          aria-label={t("lookingFor.import.newCards")}
          className="flex flex-col divide-y divide-border rounded-card border bg-card px-3"
        >
          {newCards.map((card) => (
            <li key={lookingForCardKey(card)} className="flex items-center gap-2.5 py-1.5 text-sm">
              <CardImage
                src={card.imageUrl}
                alt=""
                className="aspect-[2.5/3.5] w-8 shrink-0 rounded-sm bg-muted object-cover"
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{card.name}</span>
                <span className="truncate text-xs text-foreground/70">
                  {lookingForCardSubtitle(card)}
                </span>
              </span>
            </li>
          ))}
          {hiddenCardCount > 0 && (
            <li className="py-2 text-sm text-foreground/70">
              {t("lookingFor.import.moreCards", { count: hiddenCardCount })}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
