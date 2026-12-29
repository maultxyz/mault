import { AddConditionMenu } from "@/features/bins/components/add-condition-menu";
import { Button } from "@/components/ui/button";
import { RULE_GROUP_MAX_NESTING } from "@/lib/constants/bins";
import { ConditionChip } from "@/features/bins/components/condition-chip";
import type { LogicDiagramProps } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import {
  isRuleConditionIncomplete,
  isRuleGroup,
  type BinCondition,
  type BinRuleGroup,
} from "@magic-vault/shared";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";

export function LogicDiagram({
  group,
  depth = 0,
  openConditionId,
  onOpenConditionChange,
  onChange,
  onAddCondition,
}: LogicDiagramProps) {
  const { t } = useTranslation("bins");
  const isAnyGroup = group.combinator === "or";
  const isAlternatives = isAnyGroup && group.conditions.length > 1;

  const replaceItem = (item: BinCondition | BinRuleGroup) =>
    onChange({
      ...group,
      conditions: group.conditions.map((existing) =>
        existing.id === item.id ? item : existing,
      ),
    });

  const removeItem = (itemId: string) =>
    onChange({
      ...group,
      conditions: group.conditions.filter((existing) => existing.id !== itemId),
    });

  return (
    <div
      role="group"
      aria-label={
        isAlternatives
          ? t("ruleBuilder.flow.anyGroup")
          : t("ruleBuilder.flow.allGroup")
      }
      className={cn(
        "flex min-w-0 gap-1.5",
        isAlternatives ? "flex-col items-start" : "flex-row flex-wrap items-center",
        depth > 0 && "rounded-lg border border-dashed p-1.5",
      )}
    >
      {depth > 0 && (
        <Button
          type="button"
          variant="ghost"
          aria-label={`${t(isAnyGroup ? "ruleBuilder.flow.anyOf" : "ruleBuilder.flow.allOf")}: ${t("ruleBuilder.flow.switchGroup")}`}
          title={t("ruleBuilder.flow.switchGroup")}
          onClick={() =>
            onChange({ ...group, combinator: isAnyGroup ? "and" : "or" })
          }
        >
          {isAnyGroup ? t("ruleBuilder.flow.anyOf") : t("ruleBuilder.flow.allOf")}
        </Button>
      )}
      {group.conditions.map((item, index) => (
        <Fragment key={item.id}>
          {index > 0 && (
            <span
              className={cn(
                "text-2xs font-semibold text-foreground/70",
                isAlternatives && "pl-2",
              )}
            >
              {isAlternatives ? t("or") : t("and")}
            </span>
          )}
          {isRuleGroup(item) ? (
            <LogicDiagram
              group={item}
              depth={depth + 1}
              openConditionId={openConditionId}
              onOpenConditionChange={onOpenConditionChange}
              onChange={replaceItem}
              onAddCondition={onAddCondition}
            />
          ) : (
            <ConditionChip
              condition={item}
              isOpen={openConditionId === item.id}
              onOpenChange={(open) => {
                onOpenConditionChange(open ? item.id : null);
                if (!open && isRuleConditionIncomplete(item)) removeItem(item.id);
              }}
              onChange={replaceItem}
              onRemove={() => removeItem(item.id)}
            />
          )}
        </Fragment>
      ))}
      {depth > 0 && (
        <AddConditionMenu
          variant="ghost"
          label={isAnyGroup ? t("or") : t("and")}
          ariaLabel={
            isAnyGroup
              ? t("ruleBuilder.flow.addOr")
              : t("ruleBuilder.flow.addAnd")
          }
          onPick={(fieldMeta) => {
            const condition = onAddCondition(fieldMeta);
            onChange({ ...group, conditions: [...group.conditions, condition] });
          }}
        />
      )}
      {depth > 0 && depth < RULE_GROUP_MAX_NESTING && (
        <AddConditionMenu
          variant="ghost"
          label={t("ruleBuilder.flow.addGroup")}
          ariaLabel={t("ruleBuilder.flow.addGroupInside")}
          onPick={(fieldMeta) =>
            onChange({
              ...group,
              conditions: [
                ...group.conditions,
                {
                  id: crypto.randomUUID(),
                  combinator: isAnyGroup ? "and" : "or",
                  conditions: [onAddCondition(fieldMeta)],
                },
              ],
            })
          }
        />
      )}
    </div>
  );
}
