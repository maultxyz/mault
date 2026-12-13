import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFoilOptions } from "@/features/cards/api/use-foil-options";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import {
  FOIL_NONE_VALUE,
  MOBILE_SCAN_SESSION_CHIP_CLASS,
} from "@/lib/constants/scanner";
import type { MobileScanSessionChipsProps } from "@/lib/interfaces/scanner";
import { CARD_CONDITIONS, isCardCondition } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function MobileScanSessionChips({ gameFoilTypes }: MobileScanSessionChipsProps) {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const { scanCondition, setScanCondition, forceFoilType, setForceFoilType } =
    useScannedCards();
  const foilOptions = useFoilOptions(gameFoilTypes);

  return (
    <>
      <Select
        value={scanCondition}
        onValueChange={(value) => {
          if (isCardCondition(value)) setScanCondition(value);
        }}
      >
        <SelectTrigger
          aria-label={t("mobileScan.condition")}
          className={MOBILE_SCAN_SESSION_CHIP_CLASS}
        >
          <SelectValue>{scanCondition}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {CARD_CONDITIONS.map((condition) => (
            <SelectItem key={condition} value={condition}>
              {tCards(`condition.names.${condition}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {foilOptions.length > 0 && (
        <Select
          value={forceFoilType ?? FOIL_NONE_VALUE}
          onValueChange={(value) =>
            setForceFoilType(
              value === FOIL_NONE_VALUE || value == null ? null : value,
            )
          }
        >
          <SelectTrigger
            aria-label={t("mobileScan.foilType")}
            className={MOBILE_SCAN_SESSION_CHIP_CLASS}
          >
            <SelectValue>{forceFoilType ?? tCards("foilNone")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={FOIL_NONE_VALUE}>{tCards("foilNone")}</SelectItem>
            {foilOptions.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}
