import { Callout } from "@/components/callout";
import { cardDiagnosticsQueryOptions } from "@/features/collections/api/collections";
import type { FoilReviewPromptProps } from "@/lib/interfaces/cards";
import { needsFoilReview } from "@magic-vault/shared";
import { IconSparkles } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function FoilReviewPrompt({
  collectionGuid,
  scanId,
  card,
}: FoilReviewPromptProps) {
  const { t } = useTranslation("cards");
  const { data: diagnostics } = useQuery(
    cardDiagnosticsQueryOptions(collectionGuid, scanId),
  );
  if (!needsFoilReview(card, diagnostics?.foilDetection)) return null;

  return (
    <Callout variant="warning" icon={IconSparkles} title={t("foilReview.title")}>
      {t("foilReview.description")}
    </Callout>
  );
}
