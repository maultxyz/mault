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
import { useConditionGrades } from "@/hooks/use-condition-scale";
import { useTranslation } from "react-i18next";

export function MobileScanSessionChips({ gameFoilTypes }: MobileScanSessionChipsProps) {
  const { t } = useTranslation("scanner");
  const { t: tCards } = useTranslation("cards");
  const { scanCondition, scanCardmarketCondition, setScanCondition, forceFoilType, setForceFoilType } =
    useScannedCards();
  const conditionGrades = useConditionGrades();
  const scanGrade = conditionGrades.gradeOf({ condition: scanCondition, cardmarketCondition: scanCardmarketCondition });
  const foilOptions = useFoilOptions(gameFoilTypes);

  return (
    <>
      <Select
        value={scanGrade}
        onValueChange={(value) => {
          const fields = value ? conditionGrades.fieldsOfGrade(value) : null;
          if (fields) setScanCondition(fields.condition, fields.cardmarketCondition);
        }}
      >
        <SelectTrigger
          aria-label={t("mobileScan.condition")}
          className={MOBILE_SCAN_SESSION_CHIP_CLASS}
        >
          <SelectValue>{scanGrade}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {conditionGrades.choices.map((choice) => (
            <SelectItem key={choice.value} value={choice.value}>
              {choice.label}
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
