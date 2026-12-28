import { AddConditionMenu } from "@/features/bins/components/add-condition-menu";
import { LogicDiagram } from "@/features/bins/components/logic-diagram";
import { RULE_GROUP_MAX_NESTING } from "@/lib/constants/bins";
import type { RuleLogicBuilderProps } from "@/lib/interfaces/bins";
import {
  addConditionToRuleGroup,
  ruleGroupDepth,
  withoutEmptyRuleGroups,
  type BinRuleGroup,
  type FieldMeta,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function RuleLogicBuilder({
  group,
  onChange,
  openConditionId,
  onOpenConditionChange,
  onAddCondition,
  emptyMessage,
}: RuleLogicBuilderProps) {
  const { t } = useTranslation("bins");
  const change = (next: BinRuleGroup) => onChange(withoutEmptyRuleGroups(next));
  const addCondition = (combinator: BinRuleGroup["combinator"], fieldMeta: FieldMeta) => {
    const next = addConditionToRuleGroup(
      group,
      onAddCondition(fieldMeta),
      combinator,
      RULE_GROUP_MAX_NESTING,
      () => crypto.randomUUID(),
    );
    if (next) change(next);
  };
  const canAdd = (combinator: BinRuleGroup["combinator"]) =>
    group.conditions.length <= 1 ||
    group.combinator === combinator ||
    ruleGroupDepth(group) < RULE_GROUP_MAX_NESTING;

  return (
    <>
      {group.conditions.length === 0 ? (
        <p className="text-xs text-foreground/70">
          {emptyMessage ?? t("ruleBuilder.flow.emptyQuestion")}
        </p>
      ) : (
        <LogicDiagram
          group={group}
          openConditionId={openConditionId}
          onOpenConditionChange={onOpenConditionChange}
          onChange={change}
          onAddCondition={onAddCondition}
        />
      )}
      <div className="flex flex-wrap gap-1.5">
        {group.conditions.length === 0 ? (
          <AddConditionMenu
            label={t("ruleBuilder.flow.addStep")}
            ariaLabel={t("ruleBuilder.flow.addStep")}
            onPick={(fieldMeta) => addCondition("and", fieldMeta)}
          />
        ) : (
          <>
            {canAdd("and") && (
              <AddConditionMenu
                variant="ghost"
                label={t("ruleBuilder.flow.addAnd")}
                ariaLabel={t("ruleBuilder.flow.addAndTo")}
                onPick={(fieldMeta) => addCondition("and", fieldMeta)}
              />
            )}
            {canAdd("or") && (
              <AddConditionMenu
                variant="ghost"
                label={t("ruleBuilder.flow.addOr")}
                ariaLabel={t("ruleBuilder.flow.addOrTo")}
                onPick={(fieldMeta) => addCondition("or", fieldMeta)}
              />
            )}
            <AddConditionMenu
              variant="ghost"
              label={t("ruleBuilder.flow.addGroup")}
              ariaLabel={t("ruleBuilder.flow.addGroupTo")}
              onPick={(fieldMeta) =>
                change({
                  ...group,
                  conditions: [
                    ...group.conditions,
                    {
                      id: crypto.randomUUID(),
                      combinator: group.combinator === "or" ? "and" : "or",
                      conditions: [onAddCondition(fieldMeta)],
                    },
                  ],
                })
              }
            />
          </>
        )}
      </div>
    </>
  );
}
