import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { RuleGroupEditor } from "@/features/bins/components/rule-group-editor";
import { RuleLogicBuilder } from "@/features/bins/components/rule-logic-builder";
import type { RuleConditionsEditorProps } from "@/lib/interfaces/bins";
import { ruleConditionFor } from "@/lib/rule-groups";
import { useState } from "react";

export function RuleConditionsEditor({ group, onChange }: RuleConditionsEditorProps) {
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
  const [openConditionId, setOpenConditionId] = useState<string | null>(null);
  if (!usesRuleLogicBuilder) return <RuleGroupEditor group={group} onChange={onChange} />;
  return (
    <div className="flex flex-col gap-2">
      <RuleLogicBuilder
        group={group}
        onChange={onChange}
        openConditionId={openConditionId}
        onOpenConditionChange={setOpenConditionId}
        onAddCondition={(fieldMeta) => {
          const condition = ruleConditionFor(fieldMeta);
          setOpenConditionId(condition.id);
          return condition;
        }}
      />
    </div>
  );
}
