import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { Switch } from "@/components/ui/switch";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflowDraft } from "@/features/bins/api/use-preset-workflow-draft";
import type { ManagePassesDialogProps } from "@/lib/interfaces/bins";
import { IconArrowDown, IconArrowUp, IconTrash } from "@tabler/icons-react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ManagePassesDialog({
  workflow,
  open,
  onClose,
}: ManagePassesDialogProps) {
  const { t } = useTranslation("bins");
  const { sets } = useBinConfigs();
  const draft = usePresetWorkflowDraft(workflow);
  const passCount = draft.stages.fields.length;

  const close = () => {
    draft.discard();
    onClose();
  };

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      title={t("passes.manageTitle")}
      description={t("passes.manageDescription")}
      footer={
        <>
          <Button type="button" variant="outline" onClick={close}>
            {t("presetSelector.cancel")}
          </Button>
          <Button
            type="button"
            disabled={!draft.isDirty || draft.isSaving}
            onClick={draft.save}
          >
            {t("passes.manageSave")}
          </Button>
        </>
      }
    >
      <ol className="flex flex-col divide-y divide-border">
        {draft.stages.fields.map((field, index) => {
          const number = index + 1;
          return (
            <li
              key={field.fieldKey}
              className="flex flex-wrap items-center gap-1.5 py-1.5"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-control font-medium">
                  {t("passes.tab", { number })}
                </span>
                <span className="truncate text-xs text-foreground/70">
                  {sets.find((preset) => preset.guid === field.presetGuid)?.name ??
                    t("presetWorkflows.missingPreset")}
                </span>
              </span>
              {index > 0 && (
                <Controller
                  control={draft.form.control}
                  name={`stages.${index}.isResortMode`}
                  render={({ field: resortField }) => (
                    <label className="flex items-center gap-1.5 text-control">
                      <Switch
                        aria-label={t("passes.resortFor", { number })}
                        checked={resortField.value}
                        onCheckedChange={resortField.onChange}
                      />
                      {t("passes.resort")}
                    </label>
                  )}
                />
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("passes.moveEarlier", { number })}
                disabled={index === 0}
                onClick={() => draft.stages.move(index, index - 1)}
              >
                <IconArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("passes.moveLater", { number })}
                disabled={index === passCount - 1}
                onClick={() => draft.stages.move(index, index + 1)}
              >
                <IconArrowDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("passes.remove", { number })}
                disabled={passCount <= 1}
                onClick={() => draft.stages.remove(index)}
              >
                <IconTrash />
              </Button>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-foreground/70">{t("passes.resortHelp")}</p>
    </DynamicDialog>
  );
}
