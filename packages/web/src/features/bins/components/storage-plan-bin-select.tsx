import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ANY_BIN_VALUE } from "@/lib/constants/bins";
import type { StoragePlanBinSelectProps } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function StoragePlanBinSelect({
  id,
  label,
  assignedBinNumbers,
  binNumbers,
  disabled,
  className,
  onChange,
}: StoragePlanBinSelectProps) {
  const { t } = useTranslation("bins");
  const unusedBinNumbers = assignedBinNumbers.filter((binNumber) => !binNumbers.includes(binNumber));
  const options = [...binNumbers, ...unusedBinNumbers].sort((left, right) => left - right);
  const isAnyBin = assignedBinNumbers.length === 0;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <Select
        multiple
        value={isAnyBin ? [ANY_BIN_VALUE] : assignedBinNumbers.map(String)}
        disabled={disabled}
        onValueChange={(values) => {
          const choosesAnyBin = !isAnyBin && values.includes(ANY_BIN_VALUE);
          onChange(choosesAnyBin ? [] : values.filter((value) => value !== ANY_BIN_VALUE).map(Number));
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full min-w-24">
          <SelectValue>
            {isAnyBin
              ? t("storagePlan.assign.anyBin")
              : t("storagePlan.assign.bins", {
                  count: assignedBinNumbers.length,
                  numbers: assignedBinNumbers.join(", "),
                })}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY_BIN_VALUE}>{t("storagePlan.assign.anyBin")}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={String(option)}>
              {t("binLabel", { number: option })}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {unusedBinNumbers.length > 0 && (
        <span className="text-xs text-warning-foreground">
          {t("storagePlan.assign.unusedBins", {
            count: unusedBinNumbers.length,
            numbers: unusedBinNumbers.join(", "),
          })}
        </span>
      )}
    </div>
  );
}
