import { Badge } from "@/components/ui/badge";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { useFlowEditor } from "@/features/bins/api/flow-editor";
import { useRulePreview } from "@/features/bins/api/use-rule-preview";
import { useShowsRuleList } from "@/features/bins/api/use-shows-rule-list";
import { AddConditionMenu } from "@/features/bins/components/add-condition-menu";
import { SortTestButton } from "@/features/bins/components/sort-test-button";
import { formatRuleGroupSentence } from "@/features/bins/lib/rule-format";
import { cn } from "@/lib/utils";
import {
  binCheckOrder,
  binsOutsideCheckOrder,
  findRuleWarnings,
  firstBinFreeForNewRule,
  type BinCheckStep,
  type BinConfig,
  type FieldMeta,
} from "@magic-vault/shared";
import { IconAlertTriangle, IconArrowRight } from "@tabler/icons-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function FlowSidebar() {
  const { t } = useTranslation("bins");
  const showsRuleList = useShowsRuleList();
  const {
    draftConfigs,
    binDrafts,
    selectedBin,
    setSelectedBin,
    ruleFieldDefinitions,
  } = useBinConfigs();
  const { updateRules, createCondition } = useFlowEditor();
  const preview = useRulePreview();

  const steps = useMemo(() => binCheckOrder(draftConfigs), [draftConfigs]);
  const unusedBins = useMemo(
    () => binsOutsideCheckOrder(draftConfigs),
    [draftConfigs],
  );
  const freeBin = useMemo(
    () => firstBinFreeForNewRule(draftConfigs),
    [draftConfigs],
  );
  const warnedBins = useMemo(
    () =>
      new Set(findRuleWarnings(draftConfigs).map((warning) => warning.binNumber)),
    [draftConfigs],
  );

  if (!showsRuleList) return null;

  const configByBin = new Map(
    draftConfigs.map((config) => [config.binNumber, config]),
  );
  const showsCounts = preview.cards.length > 0;
  let questionNumber = 0;
  const lastStep = steps[steps.length - 1];
  const endsWithEverythingElse = lastStep?.kind === "everythingElse";
  const rows: (BinCheckStep | { config: BinConfig })[] = [
    ...(endsWithEverythingElse ? steps.slice(0, -1) : steps),
    ...unusedBins.map((config) => ({ config })),
    ...(endsWithEverythingElse ? [lastStep] : []),
  ];

  const addStep = (fieldMeta: FieldMeta) => {
    if (!freeBin) return;
    updateRules(freeBin.binNumber, (rules) => ({
      ...rules,
      combinator: "and",
      conditions: [createCondition(fieldMeta)],
    }));
    setSelectedBin(freeBin.binNumber);
  };

  const stepText = (step: BinCheckStep) => {
    const config = configByBin.get(step.binNumber);
    if (step.kind === "pickList") return t("ruleBuilder.flow.pickListQuestion");
    if (step.kind === "lowMatch") {
      return t("ruleBuilder.flow.lowMatchQuestion", {
        percent: config?.lowMatchPercent,
      });
    }
    if (step.kind === "everythingElse") return t("ruleBuilder.everythingElse");
    return config
      ? formatRuleGroupSentence(config.rules, ruleFieldDefinitions, t)
      : "";
  };

  const rowClass = (isSelected: boolean) =>
    cn(
      "flex w-full items-center gap-2 px-2 py-1.5 text-left outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
      isSelected && "bg-foreground/6",
    );

  return (
    <div className="flex min-h-0 flex-col gap-2 overflow-y-auto" data-tour="flow-sidebar">
      <SortTestButton disabled={false} />
      <p className="text-xs text-foreground/70">{t("ruleBuilder.flow.hint")}</p>
      <ol className="flex shrink-0 flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
        {rows.map((row) => {
          if ("config" in row) {
            const { config } = row;
            const isSelected = config.binNumber === selectedBin;
            return (
              <li key={`unused-${config.binNumber}`}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  className={rowClass(isSelected)}
                  onClick={() => setSelectedBin(config.binNumber)}
                >
                  <span className="w-4 shrink-0" />
                  <span className="flex min-w-0 flex-1">
                    <Badge variant="secondary">
                      {config.isDisabled
                        ? t("ruleBuilder.flow.off")
                        : t("ruleBuilder.flow.noRule")}
                    </Badge>
                  </span>
                  {config.binNumber in binDrafts && (
                    <Badge variant="outline">{t("ruleBuilder.unsaved")}</Badge>
                  )}
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {t("binLabel", { number: config.binNumber })}
                  </span>
                </button>
              </li>
            );
          }
          const step = row;
          const isQuestion = step.kind === "first" || step.kind === "rules";
          if (isQuestion) questionNumber += 1;
          const ownsBin = step.kind !== "lowMatch";
          const isSelected = ownsBin && step.binNumber === selectedBin;
          return (
            <li key={`${step.kind}-${step.binNumber}`}>
              <button
                type="button"
                aria-pressed={isSelected}
                className={rowClass(isSelected)}
                onClick={() => setSelectedBin(step.binNumber)}
              >
                <span className="w-4 shrink-0 text-xs text-foreground/70 tabular-nums">
                  {isQuestion ? questionNumber : ""}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="line-clamp-2 text-xs font-medium wrap-break-word">
                    {stepText(step)}
                  </span>
                  {showsCounts && ownsBin && (
                    <span className="text-2xs text-foreground/70">
                      {t("ruleBuilder.preview.tileCount", {
                        count: preview.countByBin.get(step.binNumber) ?? 0,
                      })}
                    </span>
                  )}
                </span>
                {ownsBin && warnedBins.has(step.binNumber) && (
                  <IconAlertTriangle
                    aria-label={t("ruleBuilder.warnings.badge")}
                    className="size-3.5 shrink-0 text-warning-foreground"
                  />
                )}
                {ownsBin && step.binNumber in binDrafts && (
                  <Badge variant="outline">{t("ruleBuilder.unsaved")}</Badge>
                )}
                <IconArrowRight
                  aria-hidden
                  className="size-3.5 shrink-0 text-foreground/70"
                />
                <span className="shrink-0 text-xs font-semibold tabular-nums">
                  {t("binLabel", { number: step.binNumber })}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <AddConditionMenu
        label={t("ruleBuilder.flow.addStep")}
        ariaLabel={t("ruleBuilder.flow.addStep")}
        onPick={addStep}
        disabled={!freeBin}
      />
      {!freeBin && (
        <p className="text-xs text-foreground/70">
          {t("ruleBuilder.flow.noFreeBin")}
        </p>
      )}
    </div>
  );
}
