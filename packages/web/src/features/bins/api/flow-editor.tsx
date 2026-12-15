import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import {
  binFormValuesFromConfig,
  binFormValuesMatch,
} from "@/features/bins/lib/bin-drafts";
import type { FlowEditor } from "@/lib/interfaces/bins";
import { ruleConditionFor } from "@/lib/rule-groups";
import { withoutEmptyRuleGroups, type BinRuleGroup } from "@magic-vault/shared";
import { createContext, useContext, useState, type ReactNode } from "react";

const FlowEditorContext = createContext<FlowEditor | null>(null);

export function FlowEditorProvider({ children }: { children: ReactNode }) {
  const { configs, binDrafts, setBinDraft, selectedBin } = useBinConfigs();
  const [panelSeed, setPanelSeed] = useState(0);
  const [openConditionId, setOpenConditionId] = useState<string | null>(null);

  const updateBin: FlowEditor["updateBin"] = (binNumber, update) => {
    const savedConfig = configs.find((config) => config.binNumber === binNumber);
    if (!savedConfig) return;
    const baseline = binFormValuesFromConfig(savedConfig);
    const next = update(binDrafts[binNumber] ?? baseline);
    setBinDraft(binNumber, binFormValuesMatch(next, baseline) ? null : next);
    if (binNumber === selectedBin) setPanelSeed((seed) => seed + 1);
  };

  const updateRules: FlowEditor["updateRules"] = (binNumber, update) =>
    updateBin(binNumber, (values) => {
      const next = update(values.rules as BinRuleGroup);
      return next ? { ...values, rules: withoutEmptyRuleGroups(next) } : values;
    });

  const createCondition: FlowEditor["createCondition"] = (fieldMeta) => {
    const condition = ruleConditionFor(fieldMeta);
    setOpenConditionId(condition.id);
    return condition;
  };

  return (
    <FlowEditorContext.Provider
      value={{
        updateBin,
        updateRules,
        createCondition,
        panelSeed,
        openConditionId,
        setOpenConditionId,
      }}
    >
      {children}
    </FlowEditorContext.Provider>
  );
}

export function useFlowEditor(): FlowEditor {
  const editor = useContext(FlowEditorContext);
  if (!editor) throw new Error("useFlowEditor needs a FlowEditorProvider");
  return editor;
}
