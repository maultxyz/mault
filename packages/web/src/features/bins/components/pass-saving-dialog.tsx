import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { PASS_SAVING_CHOICES } from "@/lib/constants/bins";
import type { PassSavingDialogProps } from "@/lib/interfaces/bins";
import { passSavingSchema, type PassSavingFormValues } from "@/schemas/sort-bins.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { orderedWorkflowSteps } from "@magic-vault/shared";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function PassSavingDialog({
  workflow,
  step,
  number,
  open,
  onClose,
}: PassSavingDialogProps) {
  const { t } = useTranslation("bins");
  const { saveStages, isSaving } = usePresetWorkflows();
  const savedValues: PassSavingFormValues = {
    choice: step.isResortMode ? "update" : "copy",
  };
  const form = useForm<PassSavingFormValues>({
    resolver: zodResolver(passSavingSchema),
    values: savedValues,
  });
  const isDirty = form.formState.isDirty;
  const choice = form.watch("choice");

  const close = () => {
    form.reset(savedValues);
    onClose();
  };

  const submit = form.handleSubmit(async (values) => {
    const stages = orderedWorkflowSteps(workflow).map((candidate) => ({
      stepGuid: candidate.guid,
      presetGuid: candidate.presetGuid,
      isResortMode:
        candidate.guid === step.guid
          ? values.choice === "update"
          : candidate.isResortMode,
    }));
    if (await saveStages(workflow, stages)) onClose();
  });

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      title={t("passes.savingTitle", { number })}
      description={t("passes.savingDescription", { previous: number - 1 })}
      footer={
        <>
          <Button type="button" variant="outline" onClick={close}>
            {t("presetSelector.cancel")}
          </Button>
          <Button
            type="button"
            disabled={!isDirty || isSaving}
            onClick={() => void submit()}
          >
            {t("passes.savingSave")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <Controller
          control={form.control}
          name="choice"
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("passes.savingTitle", { number })}
              value={field.value}
              onChange={field.onChange}
              items={PASS_SAVING_CHOICES.map((key) => ({
                key,
                label: t(`passes.savingChoices.${key}.label`),
              }))}
            />
          )}
        />
        <p className="text-xs text-foreground/70">
          {t(`passes.savingChoices.${choice}.description`)}
        </p>
      </div>
    </DynamicDialog>
  );
}
