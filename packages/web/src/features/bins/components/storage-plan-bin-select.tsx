import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ANY_BIN_VALUE } from "@/lib/constants/bins";
import type { StoragePlanBinSelectProps } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function StoragePlanBinSelect({
  id,
  label,
  binNumber,
  binNumbers,
  disabled,
  className,
  onChange,
}: StoragePlanBinSelectProps) {
  const { t } = useTranslation("bins");
  const isUnusedBin = binNumber != null && !binNumbers.includes(binNumber);
  const options = isUnusedBin ? [...binNumbers, binNumber].sort((left, right) => left - right) : binNumbers;
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <Select
        value={binNumber == null ? ANY_BIN_VALUE : String(binNumber)}
        disabled={disabled}
        onValueChange={(value) => {
          if (value) onChange(value === ANY_BIN_VALUE ? null : Number(value));
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full min-w-24">
          <SelectValue>
            {binNumber == null ? t("storagePlan.assign.anyBin") : t("binLabel", { number: binNumber })}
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
      {isUnusedBin && (
        <span className="text-xs text-warning-foreground">{t("storagePlan.assign.unusedBin")}</span>
      )}
    </div>
  );
}
