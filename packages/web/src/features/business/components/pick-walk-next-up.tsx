import { Button } from "@/components/ui/button";
import { CardThumbnail } from "@/components/card-thumbnail";
import { HotkeyHint } from "@/components/hotkey-hint";
import {
  pickWalkOrderLabel,
  pickWalkPlaceTitle,
  pickWalkPrintingLabel,
  pickWalkSpotLabel,
} from "@/features/business/lib/pick-walk-labels";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { PickWalkNextUpProps } from "@/lib/interfaces/business";
import { IconCheck, IconEyeOff } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PickWalkNextUp({
  entry,
  showOrderName,
  canPick,
  isReleasing = false,
  isCurrent = false,
  onPicked,
  onMissing,
}: PickWalkNextUpProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const orderLabel = pickWalkOrderLabel(entry, showOrderName, t);
  const showsHotkeys = isCurrent && !isMobile;

  return (
    <section
      aria-label={t("orders.pickWalk.nextUp")}
      data-pick-row={isCurrent ? "active" : undefined}
      className="flex flex-col gap-3 rounded-card border bg-card p-4 max-md:scroll-mb-28 md:flex-row md:items-center md:p-3"
    >
      <div className="flex min-w-0 flex-1 items-center gap-4 md:gap-3">
        <CardThumbnail image={entry.card.image} previewName={entry.card.name} className="w-20 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate font-heading text-lg leading-tight font-semibold">
            {pickWalkPlaceTitle(entry, t)}
          </p>
          <p className="text-lg leading-tight font-semibold text-primary tabular-nums">
            {pickWalkSpotLabel(entry, t)}
          </p>
          <p className="mt-1 truncate text-sm font-medium">{entry.card.name}</p>
          <p className="truncate text-xs text-foreground/70">
            {[pickWalkPrintingLabel(entry, t), orderLabel].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      {canPick && (
        <div className="flex shrink-0 gap-1.5">
          <Button
            variant="outline"
            size="lg"
            className="max-md:flex-1"
            disabled={isReleasing}
            aria-label={t("orders.pickWalk.cantFindCard", { name: entry.card.name })}
            onClick={onMissing}
          >
            <IconEyeOff />
            {t("orders.pickWalk.cantFind")}
            {showsHotkeys && <HotkeyHint id="pickMissing" />}
          </Button>
          <Button
            size="lg"
            data-next-up-pick
            className="max-md:flex-2 md:min-w-36"
            aria-label={
              entry.orderRef == null
                ? t("orders.pickCopy", { name: entry.card.name })
                : t("orders.pickCopyForOrder", {
                    name: entry.card.name,
                    order: entry.orderRef,
                  })
            }
            onClick={onPicked}
          >
            <IconCheck />
            {t("orders.markPicked")}
            {showsHotkeys && <HotkeyHint id="pickToggle" />}
          </Button>
        </div>
      )}
    </section>
  );
}
