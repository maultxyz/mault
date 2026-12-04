import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { Switch } from "@/components/ui/switch";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { SORTING_RULES_PATH, sortingRulesPresetPath } from "@/lib/constants/bins";
import type { RemovePassDialogProps } from "@/lib/interfaces/bins";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function RemovePassDialog({
  step,
  number,
  open,
  onClose,
}: RemovePassDialogProps) {
  const { t } = useTranslation("bins");
  const navigate = useNavigate();
  const { sets } = useBinConfigs();
  const { workflows, removePass, isSaving } = usePresetWorkflows();
  const [deletesRules, setDeletesRules] = useState(true);
  const preset = sets.find((candidate) => candidate.guid === step.presetGuid);
  const name = preset?.name ?? t("presetWorkflows.missingPreset");
  const canDeleteRules =
    !!preset &&
    !preset.isActive &&
    !workflows.some((workflow) =>
      workflow.steps.some(
        (candidate) =>
          candidate.guid !== step.guid &&
          candidate.presetGuid === step.presetGuid,
      ),
    );

  const confirm = async () => {
    const result = await removePass(step.guid, canDeleteRules && deletesRules);
    if (!result.removed) return;
    onClose();
    navigate(
      result.nextPresetGuid
        ? sortingRulesPresetPath(result.nextPresetGuid)
        : SORTING_RULES_PATH,
    );
  };

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={t("passes.removeTitle", { number })}
      description={t("passes.removeDescription")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("presetSelector.cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isSaving}
            onClick={() => void confirm()}
          >
            {t("passes.removeConfirm")}
          </Button>
        </>
      }
    >
      {canDeleteRules ? (
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-2 text-control">
            <Switch
              aria-label={t("passes.removeDeleteRules")}
              checked={deletesRules}
              onCheckedChange={setDeletesRules}
            />
            {t("passes.removeDeleteRules")}
          </label>
          <p className="text-xs text-foreground/70">
            {t("passes.removeDeleteRulesHelp", { name })}
          </p>
        </div>
      ) : (
        <p className="text-xs text-foreground/70">
          {t("passes.removeUsedElsewhere", { name })}
        </p>
      )}
    </DynamicDialog>
  );
}
