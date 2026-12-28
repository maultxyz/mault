import { ScanPhoto } from "@/components/scan-photo";
import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useScanImage } from "@/features/cards/api/use-scan-image";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { CardSearchResultTile } from "@/features/cards/components/card-search-result-tile";
import { ReviewGridAttributeFields } from "@/features/cards/components/review-grid-attribute-fields";
import { useCardAlternativeMatches } from "@/features/collections/api/use-card-alternative-matches";
import type { ReviewFixDialogProps } from "@/lib/interfaces/cards";
import { cardSearchResultKey } from "@magic-vault/shared";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ReviewFixDialog({
  card,
  attributes,
  onAttributesChange,
  onApprove,
  onSelect,
  onClose,
}: ReviewFixDialogProps) {
  const { t } = useTranslation("cards");
  const { data: capturedImageUrl } = useScanImage(card?.collectionGuid, card?.scanId);
  const alternativeMatches = useCardAlternativeMatches(
    card?.collectionGuid,
    card?.scanId,
    undefined,
    card?.hasAlternatives ? 1 : 0,
  );
  const otherMatches = (alternativeMatches ?? []).filter((match) => match.id !== card?.card.id);

  return (
    <DynamicDialog
      open={!!card}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={t("reviewGrid.correctTitle", { name: card?.card.name ?? "" })}
    >
      {card && attributes && (
        <div className="flex flex-col gap-5">
          {capturedImageUrl && (
            <div className="relative mx-auto aspect-[2.5/3.5] w-40 shrink-0 overflow-hidden rounded-lg bg-muted">
              <ScanPhoto src={capturedImageUrl} alt={t("cardPicker.scannedAlt")} />
            </div>
          )}
          {otherMatches.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{t("cardDetailPanel.similarMatches")}</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {otherMatches.map((match) => (
                  <CardSearchResultTile
                    key={cardSearchResultKey(match)}
                    card={match}
                    onClick={() => onSelect(card, match)}
                  />
                ))}
              </div>
            </section>
          )}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{t("reviewGrid.findCard")}</h3>
            <CardCorrectionSearch
              key={card.scanId}
              inline
              collectionGuid={card.collectionGuid}
              initialQuery={card.card.name}
              onSelect={(correctedCard) => onSelect(card, correctedCard)}
              onCancel={onClose}
            />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{t("reviewGrid.editDetails")}</h3>
            <ReviewGridAttributeFields
              card={card}
              attributes={attributes}
              onChange={(next) => onAttributesChange(card, next)}
            />
            <Button variant="outline" onClick={() => onApprove(card)}>
              <IconCheck />
              {t("reviewGrid.saveDetailsAndApprove")}
            </Button>
          </section>
        </div>
      )}
    </DynamicDialog>
  );
}
