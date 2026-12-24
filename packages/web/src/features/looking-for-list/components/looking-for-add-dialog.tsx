import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { LookingForCardSearch } from "@/features/looking-for-list/components/looking-for-card-search";
import type { LookingForAddDialogProps } from "@/lib/interfaces/looking-for-list";
import { lookingForCardKey, type LookingForCard, type LookingForCardRef } from "@magic-vault/shared";
import { IconStar, IconStarFilled } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LookingForAddDialog({
  open,
  onOpenChange,
  mostWanted,
  onAdd,
  onToggleMostWanted,
}: LookingForAddDialogProps) {
  const { t } = useTranslation("cards");
  const [addedCards, setAddedCards] = useState<LookingForCardRef[]>([]);
  const mostWantedKeys = new Set(mostWanted.map(lookingForCardKey));

  const add = async (card: LookingForCard) => {
    setAddedCards((current) => [...current, card]);
    if (await onAdd(card)) return;
    setAddedCards((current) => current.filter((added) => added !== card));
  };

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) setAddedCards([]);
        onOpenChange(isOpen);
      }}
      title={t("lookingFor.manage.addCards")}
      description={t("lookingFor.manage.addDescription")}
      className="md:max-w-2xl"
      footer={
        <Button onClick={() => onOpenChange(false)}>{t("lookingFor.manage.done")}</Button>
      }
    >
      <LookingForCardSearch
        isUnlimited
        disabled={false}
        selectedCards={[...mostWanted, ...addedCards]}
        resultsClassName="max-h-[55dvh]"
        onAdd={(card) => void add(card)}
        renderExtraAction={(card) => {
          const isMostWanted = mostWantedKeys.has(lookingForCardKey(card));
          const label = t("lookingFor.manage.markMostWanted", { name: card.name });
          return (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-pressed={isMostWanted}
              aria-label={label}
              title={label}
              onClick={() => onToggleMostWanted(card)}
            >
              {isMostWanted ? <IconStarFilled /> : <IconStar />}
            </Button>
          );
        }}
      />
    </DynamicDialog>
  );
}
