import { useUsesRuleLogicBuilder } from "@/features/bins/api/use-uses-rule-logic-builder";
import { RuleGroupEditor } from "@/features/bins/components/rule-group-editor";
import { RuleLogicBuilder } from "@/features/bins/components/rule-logic-builder";
import type { RuleConditionsEditorProps } from "@/lib/interfaces/bins";
import { ruleConditionFor } from "@/lib/rule-groups";
import { useState } from "react";
import { CardOnlyRuleFields } from "@/features/bins/api/rule-field-scope";

export function RuleConditionsEditor({ group, onChange }: RuleConditionsEditorProps) {
  const usesRuleLogicBuilder = useUsesRuleLogicBuilder();
  const [openConditionId, setOpenConditionId] = useState<string | null>(null);
  if (!usesRuleLogicBuilder) {
    return (
      <CardOnlyRuleFields>
        <RuleGroupEditor group={group} onChange={onChange} />
      </CardOnlyRuleFields>
    );
  }
  return (
    <CardOnlyRuleFields>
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
    </CardOnlyRuleFields>
  );
}
