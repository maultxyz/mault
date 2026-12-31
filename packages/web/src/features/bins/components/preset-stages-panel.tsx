import { Button } from "@/components/ui/button";
import { useActivePresetWorkflow } from "@/features/bins/api/use-active-preset-workflow";
import { presetWorkflowPath } from "@/lib/constants/bins";
import { IconListNumbers } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PresetStagesPanel() {
  const { t } = useTranslation("bins");
  const { workflow, step, stageNumber, stageCount, label } =
    useActivePresetWorkflow();

  if (!workflow || !step) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border bg-card p-3 md:p-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{label}</span>
        <span className="text-xs text-foreground/70">
          {t("presetWorkflows.stageOf", {
            number: stageNumber,
            count: stageCount,
          })}
        </span>
        {stageNumber > 1 && (
          <span className="text-xs text-foreground/70">
            {t(
              step.isResortMode
                ? "presetWorkflows.savingUpdates"
                : "presetWorkflows.savingCopies",
            )}
          </span>
        )}
      </div>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link to={presetWorkflowPath(workflow.guid)} />}
      >
        <IconListNumbers /> {t("presetWorkflows.editStages")}
      </Button>
    </div>
  );
}
