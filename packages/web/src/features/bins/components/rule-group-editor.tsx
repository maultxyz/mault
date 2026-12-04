import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { ConditionRow } from "@/features/bins/components/condition-row";
import { SentenceConditionRow } from "@/features/bins/components/sentence-condition-row";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { SORTING_RULES_BUILDER_FLAG } from "@/lib/constants/bins";
import type { RuleGroupEditorProps } from "@/lib/interfaces/bins";
import { BinCondition, BinRuleGroup, isRuleGroup } from "@magic-vault/shared";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

function createCondition(): BinCondition {
  return {
    id: crypto.randomUUID(),
    field: "rarity",
    operator: "in",
    value: [],
  };
}

function createGroup(): BinRuleGroup {
  return {
    id: crypto.randomUUID(),
    combinator: "and",
    conditions: [createCondition()],
  };
}

export function RuleGroupEditor({
  group,
  onChange,
  onRemove,
  depth = 0,
}: RuleGroupEditorProps) {
  const { t } = useTranslation("bins");
  const usesSentenceRows = useFeatureFlag(SORTING_RULES_BUILDER_FLAG);
  const Row = usesSentenceRows ? SentenceConditionRow : ConditionRow;
  const updateCondition = useCallback(
    (index: number, updated: BinCondition | BinRuleGroup) => {
      const newConditions = [...group.conditions];
      newConditions[index] = updated;
      onChange({ ...group, conditions: newConditions });
    },
    [group, onChange],
  );

  const removeCondition = useCallback(
    (index: number) => {
      const newConditions = group.conditions.filter((_, i) => i !== index);
      onChange({ ...group, conditions: newConditions });
    },
    [group, onChange],
  );

  const addCondition = useCallback(() => {
    onChange({
      ...group,
      conditions: [...group.conditions, createCondition()],
    });
  }, [group, onChange]);

  const addGroup = useCallback(() => {
    onChange({
      ...group,
      conditions: [...group.conditions, createGroup()],
    });
  }, [group, onChange]);

  const toggleCombinator = useCallback(
    (combinator: "and" | "or") => {
      onChange({ ...group, combinator });
    },
    [group, onChange],
  );

  return (
    <div
      className={`flex flex-col gap-2 ${depth > 0 ? "rounded-lg border border-dashed p-2.5" : ""}`}
    >
      <div className="flex items-center gap-1.5">
        <ButtonGroup data-tour={depth === 0 ? "rule-combinator" : undefined}>
          <Button
            type="button"
            variant={group.combinator === "and" ? "outline-selected" : "outline"}
            aria-pressed={group.combinator === "and"}
            onClick={() => toggleCombinator("and")}
          >
            {t("and")}
          </Button>
          <Button
            type="button"
            variant={group.combinator === "or" ? "outline-selected" : "outline"}
            aria-pressed={group.combinator === "or"}
            onClick={() => toggleCombinator("or")}
          >
            {t("or")}
          </Button>
        </ButtonGroup>

        {onRemove && (
          <Button aria-label={t("common:a11y.removeGroup")} type="button" variant="ghost" size="icon" onClick={onRemove}>
            <IconTrash />
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2 pl-4 max-md:pl-0">
        {group.conditions.map((item, index) =>
          isRuleGroup(item) ? (
            <RuleGroupEditor
              key={item.id}
              group={item}
              onChange={(updated) => updateCondition(index, updated)}
              onRemove={() => removeCondition(index)}
              depth={depth + 1}
            />
          ) : (
            <Row
              key={item.id}
              condition={item}
              onChange={(updated) => updateCondition(index, updated)}
              onRemove={() => removeCondition(index)}
            />
          ),
        )}
        {group.conditions.length === 0 && (
          <Callout>
            {t("ruleGroupEditor.emptyState")}
          </Callout>
        )}
      </div>

      <ButtonGroup className="ml-4 max-md:ml-0">
        <Button
          type="button"
          variant="outline"
          onClick={addCondition}
          data-tour={depth === 0 ? "edit-sorting-rule" : undefined}
        >
          <IconPlus /> {t("ruleGroupEditor.addCondition")}
        </Button>
        {depth < 2 && (
          <Button
            type="button"
            variant="outline"
            onClick={addGroup}
            data-tour={depth === 0 ? "add-rule-group" : undefined}
          >
            <IconPlus /> {t("ruleGroupEditor.addGroup")}
          </Button>
        )}
      </ButtonGroup>
    </div>
  );
}
