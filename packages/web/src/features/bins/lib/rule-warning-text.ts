import type { RuleWarning } from "@magic-vault/shared";
import type { TFunction } from "i18next";

export function ruleWarningText(
  warning: RuleWarning,
  t: TFunction<"bins">,
): string {
  switch (warning.kind) {
    case "noCatchAll":
      return t("ruleBuilder.warnings.noCatchAll");
    case "incomplete":
      return t("ruleBuilder.warnings.incomplete", {
        bin: warning.binNumber,
        count: warning.conditionCount,
      });
    case "shadowed":
      return t("ruleBuilder.warnings.shadowed", {
        bin: warning.binNumber,
        other: warning.shadowedByBinNumber,
      });
  }
}
