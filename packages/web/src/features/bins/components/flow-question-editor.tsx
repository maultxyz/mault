import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useFlowEditor } from "@/features/bins/api/flow-editor";
import { BinConfigPanel } from "@/features/bins/components/bin-config-panel";
import { BinMatchPreview } from "@/features/bins/components/bin-match-preview";
import { RuleLogicBuilder } from "@/features/bins/components/rule-logic-builder";
import { isClaimedOverflowBin } from "@/features/bins/lib/bin-drafts";
import { ruleWarningText } from "@/features/bins/lib/rule-warning-text";
import {
  binCheckOrder,
  findRuleWarnings,
  isPickListBin,
  moveCheckStep,
  type CheckFirstMoveDirection,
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
          className="flex flex-col gap-2 rounded-card border bg-card p-3"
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
          <RuleLogicBuilder
            group={config.rules}
            onChange={(rules) => updateRules(config.binNumber, () => rules)}
            openConditionId={openConditionId}
            onOpenConditionChange={setOpenConditionId}
            onAddCondition={createCondition}
          />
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
