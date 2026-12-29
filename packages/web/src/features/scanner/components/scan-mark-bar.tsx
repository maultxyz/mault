import { HotkeyHint } from "@/components/hotkey-hint";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { nextCycledOption } from "@/features/cards/lib/cycle-option";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useSerial } from "@/features/scanner/api/use-serial";
import { useSessionScans } from "@/features/scanner/api/use-session-scans";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import { HOTKEY_PRIORITY_FALLBACK } from "@/lib/constants/hotkeys";
import {
  FOIL_NONE_VALUE,
  SCAN_MARK_CONDITION_HOTKEYS,
  SCAN_MARK_FINISH_BUTTONS_MAX,
} from "@/lib/constants/scanner";
import type { ScanCardMark } from "@/lib/interfaces/scanner";
import {
  CARD_CONDITIONS,
  MARKABLE_SCAN_SAVE_STATES,
  MISSING_PRICE_TEXT,
  scanFinishChoices,
  toCardCondition,
  type CardCondition,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ScanMarkBar() {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const isEnabled = useFeatureFlag("scanCardMarking");
  const isMobile = useIsMobile();
  const { isConnected } = useSerial();
  const { activeCollection } = useCollections();
  const { markScannedCard } = useScannedCards();
  const { priceOf, format } = usePriceSource();
  const foilOptions = useFoilOptions(activeCollection?.game?.foilTypes);
  const [announcement, setAnnouncement] = useState("");
  const latestScan = useSessionScans().find(
    (scan) => scan.saveState !== "removed",
  );
  const card = latestScan?.card;
  const markedScan =
    isEnabled &&
    !isMobile &&
    !isConnected &&
    card &&
    latestScan.collectionGuid === activeCollection?.guid &&
    MARKABLE_SCAN_SAVE_STATES.includes(latestScan.saveState)
      ? { ...latestScan, card }
      : null;
  const condition = toCardCondition(markedScan?.condition);
  const foilType = markedScan?.isFoil
    ? (markedScan.foilType ?? tCards("foil"))
    : null;
  const choices = scanFinishChoices(markedScan?.card, foilOptions, foilType);
  const finishes = choices
    ? [...(choices.allowsNonFoil ? [null] : []), ...choices.foilTypes]
    : [];
  const finishLabel = (finish: string | null) => finish ?? tCards("foilNone");

  const mark = (change: ScanCardMark, label: string) => {
    if (!markedScan) return;
    markScannedCard(markedScan.scanId, change);
    setAnnouncement(
      t("scanMark.marked", { name: markedScan.card.name, value: label }),
    );
  };
  const markCondition = (next: CardCondition) =>
    mark({ condition: next }, tCards(`condition.names.${next}`));
  const markFinish = (next: string | null) =>
    mark({ foilType: next }, finishLabel(next));

  useHotkeys(
    {
      scanMarkNM: () => markCondition("NM"),
      scanMarkLP: () => markCondition("LP"),
      scanMarkMP: () => markCondition("MP"),
      scanMarkHP: () => markCondition("HP"),
      scanMarkDMG: () => markCondition("DMG"),
      scanMarkFinish:
        finishes.length > 0
          ? () => markFinish(nextCycledOption(finishes, foilType))
          : undefined,
    },
    markedScan !== null,
    HOTKEY_PRIORITY_FALLBACK,
  );

  if (!markedScan) return null;
  const price = priceOf(
    markedScan.card,
    { isFoil: markedScan.isFoil, foilType: markedScan.foilType, stamp: markedScan.stamp },
    condition,
  );

  return (
    <section
      aria-label={t("scanMark.label")}
      className="mx-2 mt-2 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-card border bg-card p-2.5"
    >
      <div className="min-w-32 flex-1">
        <p className="truncate text-sm font-medium">{markedScan.card.name}</p>
        <p className="truncate text-xs tabular-nums text-foreground/70">
          {[
            `${markedScan.card.set.toUpperCase()} ${markedScan.card.collectorNumber}`,
            price != null ? format(price) : MISSING_PRICE_TEXT,
          ].join(" · ")}
        </p>
      </div>
      <ButtonGroup aria-label={tCards("condition.label")}>
        {CARD_CONDITIONS.map((option) => (
          <Button
            key={option}
            variant={condition === option ? "outline-selected" : "outline"}
            aria-pressed={condition === option}
            aria-label={`${option}: ${tCards(`condition.names.${option}`)}`}
            onClick={() => markCondition(option)}
          >
            {option}
            <HotkeyHint id={SCAN_MARK_CONDITION_HOTKEYS[option]} />
          </Button>
        ))}
      </ButtonGroup>
      {finishes.length > 0 && (
        <div className="flex items-center gap-1.5">
          {finishes.length <= SCAN_MARK_FINISH_BUTTONS_MAX ? (
            <ButtonGroup aria-label={t("scanMark.finish")}>
              {finishes.map((finish) => (
                <Button
                  key={finish ?? FOIL_NONE_VALUE}
                  variant={foilType === finish ? "outline-selected" : "outline"}
                  aria-pressed={foilType === finish}
                  onClick={() => markFinish(finish)}
                >
                  {finishLabel(finish)}
                </Button>
              ))}
            </ButtonGroup>
          ) : (
            <Select
              value={foilType ?? FOIL_NONE_VALUE}
              onValueChange={(value) => {
                if (value != null)
                  markFinish(value === FOIL_NONE_VALUE ? null : value);
              }}
            >
              <SelectTrigger aria-label={t("scanMark.finish")}>
                <SelectValue>{finishLabel(foilType)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {finishes.map((finish) => (
                  <SelectItem
                    key={finish ?? FOIL_NONE_VALUE}
                    value={finish ?? FOIL_NONE_VALUE}
                  >
                    {finishLabel(finish)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <HotkeyHint id="scanMarkFinish" />
        </div>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
