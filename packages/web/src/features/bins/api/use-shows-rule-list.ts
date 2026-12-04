import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { isRulesMode } from "@magic-vault/shared";

export function useShowsRuleList(): boolean {
  const { usesRuleBuilder, effectiveMode, isModeDirty } = useBinConfigs();
  return (
    usesRuleBuilder &&
    isRulesMode(effectiveMode) &&
    !effectiveMode.autoAssignField &&
    !isModeDirty
  );
}
