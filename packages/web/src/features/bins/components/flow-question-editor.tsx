import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useFlowEditor } from "@/features/bins/api/flow-editor";
import { AddConditionMenu } from "@/features/bins/components/add-condition-menu";
import { BinConfigPanel } from "@/features/bins/components/bin-config-panel";
import { BinMatchPreview } from "@/features/bins/components/bin-match-preview";
import { LogicDiagram } from "@/features/bins/components/logic-diagram";
import { isClaimedOverflowBin } from "@/features/bins/lib/bin-drafts";
import { ruleWarningText } from "@/features/bins/lib/rule-warning-text";
import { RULE_GROUP_MAX_NESTING } from "@/lib/constants/bins";
import {
  addConditionToRuleGroup,
  binCheckOrder,
  findRuleWarnings,
  isPickListBin,
  moveCheckStep,
  ruleGroupDepth,
  type BinRuleGroup,
  type CheckFirstMoveDirection,
  type FieldMeta,
} from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowRight,
  IconArrowUp,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function FlowQuestionEditor() {
  const { t } = useTranslation("bins");
  const { draftConfigs, selectedBin } = useBinConfigs();
  const {
    updateBin,
    updateRules,
    createCondition,
    panelSeed,
    openConditionId,
    setOpenConditionId,
  } = useFlowEditor();

  const warnings = useMemo(() => findRuleWarnings(draftConfigs), [draftConfigs]);
  const questionBins = useMemo(
    () =>
      binCheckOrder(draftConfigs)
        .filter((step) => step.kind === "first" || step.kind === "rules")
        .map((step) => step.binNumber),
    [draftConfigs],
  );
  const config = draftConfigs.find(
    (candidate) => candidate.binNumber === selectedBin,
  );
  const questionIndex = questionBins.indexOf(selectedBin);
  const drawsQuestion =
    !!config &&
    !config.isCatchAll &&
    !config.isDisabled &&
    !isPickListBin(config) &&
    !isClaimedOverflowBin(draftConfigs, config.binNumber);

  const addToQuestion = (
    combinator: BinRuleGroup["combinator"],
    fieldMeta: FieldMeta,
  ) =>
    updateRules(selectedBin, (rules) =>
      addConditionToRuleGroup(
        rules,
        createCondition(fieldMeta),
        combinator,
        RULE_GROUP_MAX_NESTING,
        () => crypto.randomUUID(),
      ),
    );

  const moveQuestion = (direction: CheckFirstMoveDirection) => {
    const priorities = moveCheckStep(draftConfigs, selectedBin, direction);
    if (!priorities) return;
    for (const [binNumber, priority] of priorities) {
      updateBin(binNumber, (values) => ({
        ...values,
        isOverride: values.isCatchAll ? values.isOverride : true,
        overridePriority: priority,
      }));
    }
  };

  const canAdd = (rules: BinRuleGroup, combinator: BinRuleGroup["combinator"]) =>
    rules.conditions.length <= 1 ||
    rules.combinator === combinator ||
    ruleGroupDepth(rules) < RULE_GROUP_MAX_NESTING;

  return (
    <div className="flex flex-col gap-2" data-tour="flow-question">
      {warnings.length > 0 && (
        <Callout
          variant="warning"
          icon={IconAlertTriangle}
          title={t("ruleBuilder.warnings.title")}
        >
          <ul className="flex list-disc flex-col gap-0.5 pl-4">
            {warnings.map((warning) => (
              <li key={`${warning.kind}-${warning.binNumber}`}>
                {ruleWarningText(warning, t)}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      {drawsQuestion && config && (
        <section
          aria-labelledby="flow-question-title"
          className="flex flex-col gap-2 rounded-card bg-card p-3"
        >
          <div className="flex items-center gap-1.5">
            <h2
              id="flow-question-title"
              className="flex items-center gap-1.5 font-heading text-sm font-semibold"
            >
              {questionIndex >= 0
                ? t("ruleBuilder.flow.question", { number: questionIndex + 1 })
                : t("ruleBuilder.flow.newQuestion")}
              <IconArrowRight aria-hidden className="size-4 text-foreground/70" />
              {t("binLabel", { number: config.binNumber })}
            </h2>
            {questionIndex >= 0 && (
              <div className="ml-auto flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("ruleBuilder.flow.moveUp")}
                  disabled={questionIndex === 0}
                  onClick={() => moveQuestion("earlier")}
                >
                  <IconArrowUp />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("ruleBuilder.flow.moveDown")}
                  disabled={questionIndex === questionBins.length - 1}
                  onClick={() => moveQuestion("later")}
                >
                  <IconArrowDown />
                </Button>
              </div>
            )}
          </div>
          {config.rules.conditions.length === 0 ? (
            <p className="text-xs text-foreground/70">
              {t("ruleBuilder.flow.emptyQuestion")}
            </p>
          ) : (
            <LogicDiagram
              group={config.rules}
              openConditionId={openConditionId}
              onOpenConditionChange={setOpenConditionId}
              onChange={(rules) => updateRules(config.binNumber, () => rules)}
              onAddCondition={createCondition}
            />
          )}
          <div className="flex flex-wrap gap-1.5">
            {config.rules.conditions.length === 0 ? (
              <AddConditionMenu
                label={t("ruleBuilder.flow.addStep")}
                ariaLabel={t("ruleBuilder.flow.addStep")}
                onPick={(fieldMeta) => addToQuestion("and", fieldMeta)}
              />
            ) : (
              <>
                {canAdd(config.rules, "and") && (
                  <AddConditionMenu
                    variant="ghost"
                    label={t("ruleBuilder.flow.addAnd")}
                    ariaLabel={t("ruleBuilder.flow.addAndTo")}
                    onPick={(fieldMeta) => addToQuestion("and", fieldMeta)}
                  />
                )}
                {canAdd(config.rules, "or") && (
                  <AddConditionMenu
                    variant="ghost"
                    label={t("ruleBuilder.flow.addOr")}
                    ariaLabel={t("ruleBuilder.flow.addOrTo")}
                    onPick={(fieldMeta) => addToQuestion("or", fieldMeta)}
                  />
                )}
                <AddConditionMenu
                  variant="ghost"
                  label={t("ruleBuilder.flow.addGroup")}
                  ariaLabel={t("ruleBuilder.flow.addGroupTo")}
                  onPick={(fieldMeta) =>
                    updateRules(selectedBin, (rules) => ({
                      ...rules,
                      conditions: [
                        ...rules.conditions,
                        {
                          id: crypto.randomUUID(),
                          combinator: rules.combinator === "or" ? "and" : "or",
                          conditions: [createCondition(fieldMeta)],
                        },
                      ],
                    }))
                  }
                />
              </>
            )}
          </div>
          <BinMatchPreview binNumber={config.binNumber} />
        </section>
      )}
      <BinConfigPanel
        key={`${selectedBin}-${panelSeed}`}
        hidesRules={drawsQuestion}
      />
    </div>
  );
}
