import type { PlayingCard } from "./interfaces/card.interface";
import type { OrgSettings } from "./interfaces/org-settings.interface";

export function needsCardCorrectionConfirmation(
  orgSettings: Pick<OrgSettings, "confirmCardCorrections"> | null | undefined,
  currentCard: Pick<PlayingCard, "id"> | null | undefined,
  correctedCard: Pick<PlayingCard, "id">,
): boolean {
  return orgSettings?.confirmCardCorrections === true && !!currentCard && currentCard.id !== correctedCard.id;
}
