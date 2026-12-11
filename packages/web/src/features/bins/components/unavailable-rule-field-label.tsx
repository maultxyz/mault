import type { UnavailableRuleFieldLabelProps } from "@/lib/interfaces/bins";
import { useTranslation } from "react-i18next";

export function UnavailableRuleFieldLabel({
  fieldMeta,
}: UnavailableRuleFieldLabelProps) {
  const { t } = useTranslation("bins");
  if (fieldMeta.isDeprecated) {
    return (
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{fieldMeta.label}</span>
        <span className="text-xs text-foreground/70">
          {t("deprecatedRuleField.badge")}
        </span>
      </span>
    );
  }
  if (!fieldMeta.unavailableReason) {
    return <span className="min-w-0 flex-1 truncate">{fieldMeta.label}</span>;
  }
  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-foreground/70">{fieldMeta.label}</span>
      <span className="text-xs text-foreground/70">
        {fieldMeta.unavailableReason}
      </span>
    </span>
  );
}
