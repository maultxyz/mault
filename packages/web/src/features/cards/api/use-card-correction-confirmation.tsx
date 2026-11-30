import { ConfirmDialog } from "@/components/confirm-dialog";
import { ScanningSettingsHint } from "@/components/scanning-settings-hint";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useOrg } from "@/features/companies/api/use-organization";
import type { PendingCardCorrection } from "@/lib/interfaces/cards";
import {
  catalogPrintingLabel,
  needsCardCorrectionConfirmation,
  type PlayingCard,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

export function useCardCorrectionConfirmation() {
  const { t } = useTranslation("cards");
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const [pendingCorrection, setPendingCorrection] =
    useState<PendingCardCorrection | null>(null);

  const requestCardCorrection = useCallback(
    (
      currentCard: PlayingCard | null | undefined,
      correctedCard: PlayingCard,
      applyCorrection: () => void,
    ) => {
      if (
        !currentCard ||
        !needsCardCorrectionConfirmation(orgSettings, currentCard, correctedCard)
      ) {
        applyCorrection();
        return;
      }
      setPendingCorrection({ currentCard, correctedCard, applyCorrection });
    },
    [orgSettings],
  );

  const cardCorrectionConfirmationDialog = (
    <ConfirmDialog
      open={pendingCorrection != null}
      onOpenChange={(open) => {
        if (!open) setPendingCorrection(null);
      }}
      title={t("cardPicker.confirmCorrection.title")}
      description={
        pendingCorrection
          ? t("cardPicker.confirmCorrection.description", {
              from: pendingCorrection.currentCard.name,
              fromPrinting: catalogPrintingLabel(pendingCorrection.currentCard),
              to: pendingCorrection.correctedCard.name,
              toPrinting: catalogPrintingLabel(pendingCorrection.correctedCard),
            })
          : ""
      }
      confirmLabel={t("cardPicker.confirmCorrection.confirm")}
      cancelLabel={t("cardPicker.confirmCorrection.cancel")}
      onConfirm={() => {
        pendingCorrection?.applyCorrection();
        setPendingCorrection(null);
      }}
    >
      <ScanningSettingsHint onNavigate={() => setPendingCorrection(null)} />
    </ConfirmDialog>
  );

  return { requestCardCorrection, cardCorrectionConfirmationDialog };
}
