import { PublicSelectionBar } from "@/features/public-cards/components/public-selection-bar";
import { useCardReservationsContext } from "@/lib/card-reservations-context";
import type { ReservationReviewBarProps } from "@/lib/interfaces/card-reservations";
import { IconBookmark } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ReservationReviewBar({ showsPrices }: ReservationReviewBarProps) {
  const { t } = useTranslation("cards");
  const reservations = useCardReservationsContext();
  if (!reservations) return null;
  return (
    <PublicSelectionBar
      icon={IconBookmark}
      label={t("reservations.reviewBar", { count: reservations.cart.length })}
      cards={reservations.cart}
      showsPrices={showsPrices}
      onOpen={reservations.openComposer}
    />
  );
}
