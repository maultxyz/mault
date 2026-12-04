import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { useBinConfigs } from "@/features/bins/api/use-bin-configs";
import { usePresetWorkflows } from "@/features/bins/api/use-preset-workflows";
import { useSortingPasses } from "@/features/bins/api/use-sorting-passes";
import { ADD_PASS_DEFAULT_VALUES, sortingRulesPresetPath } from "@/lib/constants/bins";
import type { AddPassDialogProps } from "@/lib/interfaces/bins";
import { addPassSchema, type AddPassFormValues } from "@/schemas/sort-bins.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { PRESET_PASS_SOURCES } from "@magic-vault/shared";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function AddPassDialog({ open, onClose }: AddPassDialogProps) {
  const { t } = useTranslation("bins");
  const navigate = useNavigate();
  const { sets, selectedSet } = useBinConfigs();
  const { addPass, isSaving } = usePresetWorkflows();
  const { steps } = useSortingPasses();
  const nextNumber = Math.max(steps.length, 1) + 1;
  const form = useForm<AddPassFormValues>({
    resolver: zodResolver(addPassSchema),
    defaultValues: ADD_PASS_DEFAULT_VALUES,
  });
  const source = form.watch("source");
  const otherPresets = sets.filter(
    (preset) =>
      preset.guid !== selectedSet?.guid &&
      !steps.some((step) => step.presetGuid === preset.guid),
  );

  const close = () => {
    form.reset(ADD_PASS_DEFAULT_VALUES);
    onClose();
  };

  const submit = form.handleSubmit(async (values) => {
    if (!selectedSet) return;
    const createdPresetGuid = await addPass({
      presetGuid: selectedSet.guid,
      source: values.source,
      name: t("passes.presetName", {
        name: selectedSet.name,
        number: nextNumber,
      }),
      existingPresetGuid: values.existingPresetGuid ?? undefined,
    });
    if (!createdPresetGuid) return;
    close();
    navigate(sortingRulesPresetPath(createdPresetGuid));
  });

  return (
    <DynamicDialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      title={t("passes.addTitle", { number: nextNumber })}
      description={t("passes.addDescription", { number: nextNumber })}
      footer={
        <>
          <Button type="button" variant="outline" onClick={close}>
            {t("presetSelector.cancel")}
          </Button>
          <Button type="button" disabled={isSaving} onClick={() => void submit()}>
            {t("passes.addConfirm", { number: nextNumber })}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        <Controller
          control={form.control}
          name="source"
          render={({ field }) => (
            <ResponsiveSegmented
              label={t("passes.sourceLabel")}
              value={field.value}
              onChange={field.onChange}
              items={PRESET_PASS_SOURCES.filter(
                (key) => key !== "existing" || otherPresets.length > 0,
              ).map((key) => ({ key, label: t(`passes.sources.${key}.label`) }))}
            />
          )}
        />
        <p className="text-xs text-foreground/70">
          {t(`passes.sources.${source}.description`)}
        </p>
        {source === "existing" && (
          <Controller
            control={form.control}
            name="existingPresetGuid"
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="add-pass-preset">{t("passes.existingLabel")}</Label>
                <Select
                  value={field.value}
                  onValueChange={(presetGuid) => field.onChange(presetGuid)}
                >
                  <SelectTrigger id="add-pass-preset" className="w-full">
                    <SelectValue>
                      {sets.find((preset) => preset.guid === field.value)?.name ??
                        t("presetWorkflows.choosePreset")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {otherPresets.map((preset) => (
                      <SelectItem key={preset.guid} value={preset.guid}>
                        {preset.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldState.error && (
                  <p role="alert" className="text-xs text-destructive">
                    {t("passes.existingRequired")}
                  </p>
                )}
              </div>
            )}
          />
        )}
      </div>
    </DynamicDialog>
  );
}
