import { MobileScanMarkChip } from "@/features/scanner/components/mobile-scan-mark-chip";
import { FOIL_NONE_VALUE } from "@/lib/constants/scanner";
import type { MobileScanMarkRowProps, ScanCardMark } from "@/lib/interfaces/scanner";
import { CARD_CONDITIONS, scanFinishChoices, toCardCondition } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MobileScanMarkRow({ entry, foilOptions, onMark }: MobileScanMarkRowProps) {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const [announcement, setAnnouncement] = useState("");
  const condition = toCardCondition(entry.condition);
  const foilType = entry.isFoil ? (entry.foilType ?? tCards("foil")) : null;
  const choices = scanFinishChoices(entry.card, foilOptions, foilType);
  const finishes = choices ? [...(choices.allowsNonFoil ? [null] : []), ...choices.foilTypes] : [];
  const mark = (change: ScanCardMark, value: string) => {
    onMark(change);
    setAnnouncement(t("scanMark.marked", { name: entry.card.name, value }));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div role="group" aria-label={tCards("condition.label")} className="flex flex-wrap gap-1.5">
        {CARD_CONDITIONS.map((option) => (
          <MobileScanMarkChip
            key={option}
            label={option}
            accessibleName={`${option}: ${tCards(`condition.names.${option}`)}`}
            isSelected={condition === option}
            onSelect={() => mark({ condition: option }, tCards(`condition.names.${option}`))}
          />
        ))}
      </div>
      {finishes.length > 0 && (
        <div role="group" aria-label={t("scanMark.finish")} className="flex flex-wrap gap-1.5">
          {finishes.map((finish) => {
            const label = finish ?? tCards("foilNone");
            return (
              <MobileScanMarkChip
                key={finish ?? FOIL_NONE_VALUE}
                label={label}
                isSelected={foilType === finish}
                onSelect={() => mark({ foilType: finish }, label)}
              />
            );
          })}
        </div>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
