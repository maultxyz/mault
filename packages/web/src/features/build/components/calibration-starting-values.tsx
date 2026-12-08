import type {
  CalibrationStartingValue,
  CalibrationStartingValuesProps,
} from "@/lib/interfaces/build";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CalibrationStartingValues({ groups }: CalibrationStartingValuesProps) {
  const { t, i18n } = useTranslation("build");
  const hasSingleGroup = groups.length === 1;
  const formatValue = ({ value, unit }: CalibrationStartingValue) => {
    if (value === "continuous") return t("calibrationStartingValues.continuous");
    const number = value.toLocaleString(i18n.language);
    if (unit === "percent") return t("calibrationStartingValues.percent", { value: number });
    if (unit === "milliseconds") return t("calibrationStartingValues.milliseconds", { value: number });
    return number;
  };
  return (
    <div className="flex max-w-2xl flex-col gap-2 rounded-lg bg-foreground/6 px-3 py-2 text-sm/relaxed">
      <div className="flex flex-col">
        <p className="font-medium">{t("calibrationStartingValues.title")}</p>
        <p className="text-foreground/70">{t("calibrationStartingValues.intro")}</p>
      </div>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {groups.map((group) => (
          <div key={group.groupKey} className={cn("flex flex-col", hasSingleGroup && "sm:col-span-2")}>
            {!hasSingleGroup && (
              <p className="font-medium">{t(`calibrationStartingValues.groups.${group.groupKey}`)}</p>
            )}
            <dl className={cn("flex flex-col", hasSingleGroup && "sm:grid sm:grid-cols-2 sm:gap-x-6")}>
              {group.values.map((startingValue) => (
                <div key={startingValue.fieldKey} className="flex justify-between gap-3">
                  <dt className="text-foreground/70">
                    {t(`calibrationStartingValues.fields.${startingValue.fieldKey}`)}
                  </dt>
                  <dd className="font-medium tabular-nums">{formatValue(startingValue)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  );
}
