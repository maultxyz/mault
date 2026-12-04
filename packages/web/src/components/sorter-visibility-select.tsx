import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SORTER_VISIBILITY_ALL_VALUE,
  SORTER_VISIBILITY_PART_VALUE,
} from "@/lib/constants/sorter-visibility";
import type { SorterVisibilitySelectProps } from "@/lib/interfaces/sorter-model";
import {
  sorterVisibleScopeFromValue,
  sorterVisibleScopeValue,
} from "@/lib/sorter-model/sorter-visibility";
import { cn } from "@/lib/utils";
import { IconStack2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SorterVisibilitySelect({
  moduleCount,
  scope,
  onScopeChange,
  partOptionLabel,
  hasSelectedPart,
  triggerClassName,
}: SorterVisibilitySelectProps) {
  const { t } = useTranslation("common");
  const modules = Array.from({ length: moduleCount }, (_, index) => index + 1);
  const scopeLabel =
    scope.kind === "module"
      ? t("sorterModelVisibility.module", { module: scope.module })
      : scope.kind === "part"
        ? partOptionLabel
        : t("sorterModelVisibility.everything");

  return (
    <Select
      value={sorterVisibleScopeValue(scope)}
      onValueChange={(value) => onScopeChange(sorterVisibleScopeFromValue(String(value)))}
    >
      <SelectTrigger
        aria-label={t("sorterModelVisibility.label")}
        className={cn("max-w-48", triggerClassName)}
      >
        <IconStack2 aria-hidden />
        <SelectValue>{scopeLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={SORTER_VISIBILITY_ALL_VALUE}>
          {t("sorterModelVisibility.everything")}
        </SelectItem>
        {modules.map((module) => (
          <SelectItem key={module} value={sorterVisibleScopeValue({ kind: "module", module })}>
            {t("sorterModelVisibility.module", { module })}
          </SelectItem>
        ))}
        <SelectItem value={SORTER_VISIBILITY_PART_VALUE} disabled={!hasSelectedPart}>
          {partOptionLabel}
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
