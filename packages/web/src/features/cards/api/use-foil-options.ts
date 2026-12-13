import { useCardDetailCollection } from "@/features/cards/api/use-card-detail-scope";
import { useTranslation } from "react-i18next";

export function useFoilOptions(gameFoilTypes?: string[] | null): string[] {
  const { t } = useTranslation("cards");
  const collection = useCardDetailCollection();
  const foilTypes = gameFoilTypes === undefined ? collection?.game?.foilTypes : gameFoilTypes;
  return foilTypes?.length ? foilTypes : [t("foil")];
}
