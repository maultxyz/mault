import { CardFilterRadioGroup } from "@/components/card-filter-groups";
import { SET_COMPLETION_OWNERSHIP_PARAM } from "@/lib/constants/set-completion";
import type { SetCardOwnershipFilterProps } from "@/lib/interfaces/set-completion";
import { SET_CARD_OWNERSHIPS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SetCardOwnershipFilter({ copiesPerCard, ownership, onOwnershipChange }: SetCardOwnershipFilterProps) {
  const { t } = useTranslation("collections");
  return (
    <CardFilterRadioGroup
      legend={t("setCompletion.show")}
      name={SET_COMPLETION_OWNERSHIP_PARAM}
      value={ownership}
      onChange={onOwnershipChange}
      options={SET_CARD_OWNERSHIPS.map((option) => ({
        key: option,
        label:
          copiesPerCard > 1 && option !== "all"
            ? t(`setCompletion.playsetOwnership.${option}`)
            : t(`setCompletion.ownership.${option}`),
      }))}
    />
  );
}
