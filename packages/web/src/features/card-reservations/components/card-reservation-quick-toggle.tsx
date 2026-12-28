import { PublicCardTileAction } from "@/features/public-cards/components/public-card-tile-action";
import { useCardReservationsContext } from "@/lib/card-reservations-context";
import type { CardReservationQuickToggleProps } from "@/lib/interfaces/card-reservations";
import { useTranslation } from "react-i18next";

export function CardReservationQuickToggle({ entry }: CardReservationQuickToggleProps) {
  const { t } = useTranslation("cards");
  const reservations = useCardReservationsContext();
  if (!reservations || reservations.myReservationFor(entry.scanId)) return null;
  const isInCart = reservations.isInCart(entry.scanId);
  return (
    <PublicCardTileAction
      isAdded={isInCart}
      label={t("publicBrowse.catalogModeReserve")}
      accessibleLabel={t(isInCart ? "reservations.quickRemove" : "reservations.quickAdd", {
        name: entry.card.name,
      })}
      onToggle={() => reservations.toggleInCart(entry)}
    />
  );
}
