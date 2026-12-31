import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { useSortingPasses } from "@/features/bins/api/use-sorting-passes";
import { AddPassDialog } from "@/features/bins/components/add-pass-dialog";
import { ManagePassesDialog } from "@/features/bins/components/manage-passes-dialog";
import { PassSavingDialog } from "@/features/bins/components/pass-saving-dialog";
import { RemovePassDialog } from "@/features/bins/components/remove-pass-dialog";
import { PresetStageMoveDialog } from "@/features/bins/components/preset-stage-dialogs";
import { sortingRulesPresetPath } from "@/lib/constants/bins";
import type { PresetWorkflowStepMove } from "@/lib/interfaces/bins";
import { cn } from "@/lib/utils";
import {
  IconArrowRight,
  IconArrowsExchange,
  IconChevronRight,
  IconCopy,
  IconPlayerPlay,
  IconPlus,
  IconSettings,
  IconTrash,
} from "@tabler/icons-react";
import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PassTabs() {
  const { t } = useTranslation("bins");
  const { sets, selectedSet, isBinFormDirty } = useBinConfigs();
  const { start, isEntering } = usePresetWorkflows();
  const { isEnabled, workflow, steps, shownStep, shownNumber, runningStep } =
    useSortingPasses();
  const [isAdding, setIsAdding] = useState(false);
  const [isManaging, setIsManaging] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isChangingSaving, setIsChangingSaving] = useState(false);
  const [move, setMove] = useState<PresetWorkflowStepMove | null>(null);

  if (!isEnabled || !selectedSet) return null;

  const tabClass = (isShown: boolean) =>
    cn(
      "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-control font-medium outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring",
      isShown && "bg-foreground/6",
    );
  const presetName = (presetGuid: string) =>
    sets.find((preset) => preset.guid === presetGuid)?.name ??
    t("presetWorkflows.missingPreset");
  const isShownRunning = !!shownStep && shownStep.guid === runningStep?.guid;

  return (
    <section
      aria-label={t("passes.label")}
      className="flex flex-col gap-1.5 rounded-card border bg-card p-2"
      data-tour="pass-tabs"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <nav aria-label={t("passes.label")} className="flex flex-wrap items-center gap-1.5">
          {workflow ? (
            steps.map((step, index) => (
              <Fragment key={step.guid}>
                {index > 0 && (
                  <IconChevronRight
                    aria-hidden
                    className="size-4 shrink-0 text-foreground/50"
                  />
                )}
                <Link
                  to={sortingRulesPresetPath(step.presetGuid)}
                  aria-current={step.guid === shownStep?.guid ? "page" : undefined}
                  title={presetName(step.presetGuid)}
                  className={tabClass(step.guid === shownStep?.guid)}
                >
                  {t("passes.tab", { number: index + 1 })}
                  {step.guid === runningStep?.guid && (
                    <Badge variant="success">{t("passes.running")}</Badge>
                  )}
                </Link>
              </Fragment>
            ))
          ) : (
            <span aria-current="page" className={tabClass(true)}>
              {t("passes.tab", { number: 1 })}
            </span>
          )}
        </nav>
        <Button
          type="button"
          variant="outline"
          disabled={isBinFormDirty}
          title={isBinFormDirty ? t("passes.saveFirst") : undefined}
          onClick={() => setIsAdding(true)}
        >
          <IconPlus /> {t("passes.add")}
        </Button>
        {workflow && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {!workflow.isActive && (
              <Button
                type="button"
                disabled={isEntering || isBinFormDirty}
                onClick={() => void start(workflow)}
              >
                <IconPlayerPlay /> {t("passes.start")}
              </Button>
            )}
            {workflow.isActive && shownStep && !isShownRunning && (
              <Button
                type="button"
                disabled={isEntering || isBinFormDirty}
                onClick={() => setMove({ workflow, step: shownStep })}
              >
                {t("passes.switchHere", { number: shownNumber })}
                <IconArrowRight />
              </Button>
            )}
            {shownStep && (
              <Button
                type="button"
                variant="outline"
                disabled={isShownRunning || isBinFormDirty}
                title={isShownRunning ? t("passes.removeRunning") : undefined}
                onClick={() => setIsRemoving(true)}
              >
                <IconTrash /> {t("passes.removeThis")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsManaging(true)}
            >
              <IconSettings /> {t("passes.manage")}
            </Button>
          </div>
        )}
      </div>
      <p className="text-xs text-foreground/70">
        {!workflow
          ? t("passes.introSingle")
          : shownNumber === 1
            ? t("passes.introFirst", { count: steps.length })
            : t("passes.introLater", { previous: shownNumber - 1 })}
      </p>
      {workflow && shownStep && shownNumber > 1 && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-1.5">
          {shownStep.isResortMode ? (
            <IconArrowsExchange aria-hidden className="size-4 shrink-0 text-foreground/70" />
          ) : (
            <IconCopy aria-hidden className="size-4 shrink-0 text-foreground/70" />
          )}
          <p className="min-w-0 flex-1 text-xs">
            {t(
              shownStep.isResortMode ? "passes.savingUpdates" : "passes.savingCopies",
              { previous: shownNumber - 1 },
            )}
          </p>
          <Button
            type="button"
            variant="ghost"
            aria-label={t("passes.savingChangeFor", { number: shownNumber })}
            onClick={() => setIsChangingSaving(true)}
          >
            {t("passes.savingChange")}
          </Button>
        </div>
      )}
      <AddPassDialog open={isAdding} onClose={() => setIsAdding(false)} />
      {workflow && (
        <ManagePassesDialog
          workflow={workflow}
          open={isManaging}
          onClose={() => setIsManaging(false)}
        />
      )}
      {shownStep && (
        <RemovePassDialog
          step={shownStep}
          number={shownNumber}
          open={isRemoving}
          onClose={() => setIsRemoving(false)}
        />
      )}
      {workflow && shownStep && shownNumber > 1 && (
        <PassSavingDialog
          workflow={workflow}
          step={shownStep}
          number={shownNumber}
          open={isChangingSaving}
          onClose={() => setIsChangingSaving(false)}
        />
      )}
      <PresetStageMoveDialog move={move} onClose={() => setMove(null)} />
    </section>
  );
}
