import { MissingPrice } from "@/components/missing-price";
import { PublicCartCard } from "@/features/public-cards/components/public-cart-card";
import { usePriceSource } from "@/hooks/use-price-source";
import type { ReservationCartCardProps } from "@/lib/interfaces/card-reservations";
import { CARD_RESERVATION_HOLDER_QUEUE_POSITION } from "@magic-vault/shared";
import { IconBookmarkFilled, IconClockHour4 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ReservationCartCard({
  entry,
  queueLength,
  holdDays,
  price,
  showsPrices,
  onRemove,
}: ReservationCartCardProps) {
  const { t } = useTranslation("cards");
  const { format } = usePriceSource();
  const isHeld = queueLength === 0;

  return (
    <PublicCartCard
      entry={entry}
      priceLabel={showsPrices ? price == null ? <MissingPrice /> : format(price) : null}
      onRemove={onRemove}
      status={
        <span
          className={
            isHeld
              ? "flex items-center gap-1 text-xs font-medium text-success-foreground"
              : "flex items-center gap-1 text-xs font-medium text-warning-foreground"
          }
        >
          {isHeld ? (
            <IconBookmarkFilled className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <IconClockHour4 className="size-3.5 shrink-0" aria-hidden />
          )}
          {isHeld
            ? t("reservations.cartRowHeld", { count: holdDays })
            : t("reservations.cartRowInLine", {
                position: queueLength + CARD_RESERVATION_HOLDER_QUEUE_POSITION,
              })}
        </span>
      }
    />
  );
}
