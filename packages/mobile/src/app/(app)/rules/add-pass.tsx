import { zodResolver } from "@hookform/resolvers/zod";
import {
  addPassSchema,
  orderedWorkflowSteps,
  PRESET_PASS_SOURCES,
  workflowForPreset,
  type AddPassFormValues,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { useToast } from "@/components/ui/toast-provider";
import { binSetsQueryOptions } from "@/features/devices/api/devices";
import { addPresetPass, presetWorkflowsQueryOptions } from "@/features/rules/api/preset-workflows";
import { useActivePresetWorkflow } from "@/features/rules/api/use-active-preset-workflow";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { useActiveOrgId } from "@/hooks/use-org";
import { ADD_PASS_DEFAULT_VALUES } from "@/lib/constants/rules";

export default function AddPassScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { showToast } = useToast();
  const data = useRulesData();
  const { activeSet, sets } = data;
  const { workflows, isPending: areWorkflowsPending } = useActivePresetWorkflow();
  const [isPresetPickerOpen, setIsPresetPickerOpen] = useState(false);
  const workflow = workflowForPreset(workflows, activeSet?.guid);
  const steps = workflow ? orderedWorkflowSteps(workflow) : [];
  const nextNumber = Math.max(steps.length, 1) + 1;
  const otherPresets = sets.filter(
    (preset) => preset.guid !== activeSet?.guid && !steps.some((step) => step.presetGuid === preset.guid),
  );
  const form = useForm<AddPassFormValues>({
    resolver: zodResolver(addPassSchema),
    defaultValues: ADD_PASS_DEFAULT_VALUES,
  });
  const source = form.watch("source");
  const existingPresetGuid = form.watch("existingPresetGuid");

  const addPass = useMutation({
    mutationFn: (values: AddPassFormValues) =>
      addPresetPass({
        presetGuid: activeSet?.guid ?? "",
        source: values.source,
        name: t("rules.passes.presetName", { name: activeSet?.name ?? "", number: nextNumber }),
        existingPresetGuid: values.existingPresetGuid ?? undefined,
      }),
    onSuccess: ({ workflows: nextWorkflows, presets }) => {
      queryClient.setQueryData(presetWorkflowsQueryOptions(orgId).queryKey, nextWorkflows);
      queryClient.setQueryData(binSetsQueryOptions(orgId).queryKey, presets);
      showToast({ message: t("rules.passes.added", { number: nextNumber }), tone: "success" });
      const nextWorkflow = workflowForPreset(nextWorkflows, activeSet?.guid);
      router.replace({ pathname: "/rules/stages", params: { workflow: nextWorkflow?.guid ?? "" } });
    },
  });

  return (
    <Screen
      header={
        <PageHeader
          title={t("rules.passes.addTitle", { number: nextNumber })}
          subtitle={activeSet?.name}
          onBack={() => router.back()}
        />
      }
      footer={
        <Button
          label={t("rules.passes.addConfirm", { number: nextNumber })}
          loading={addPass.isPending}
          disabled={!activeSet || areWorkflowsPending}
          onPress={form.handleSubmit((values) => addPass.mutate(values))}
        />
      }
    >
      {data.isPending ? (
        <ListSkeleton rows={3} hasSubtitle />
      ) : data.isError && !activeSet ? (
        <QueryErrorState
          title={t("rules.loadFailed")}
          onRetry={() => void data.refetch()}
          isRetrying={data.isRefetching}
        />
      ) : (
        <>
          <AppText size="sm" tone="secondary">
            {t("rules.passes.addDescription", { number: nextNumber })}
          </AppText>
          {addPass.isError ? (
            <Callout tone="destructive" title={t("rules.passes.failed")} error={addPass.error} />
          ) : null}
          <SectionHeader title={t("rules.passes.sourceLabel")} />
          <Controller
            control={form.control}
            name="source"
            render={({ field }) => (
              <ListGroup>
                {PRESET_PASS_SOURCES.filter((key) => key !== "existing" || otherPresets.length > 0).map((key) => (
                  <ListRow
                    key={key}
                    title={t(`rules.passes.sources.${key}.label`)}
                    subtitle={t(`rules.passes.sources.${key}.description`)}
                    subtitleNumberOfLines={0}
                    selected={field.value === key}
                    onPress={() => field.onChange(key)}
                  />
                ))}
              </ListGroup>
            )}
          />
          {source === "existing" ? (
            <>
              <ListGroup>
                <ListRow
                  icon="rules"
                  title={t("rules.passes.existingLabel")}
                  value={otherPresets.find((preset) => preset.guid === existingPresetGuid)?.name ?? t("rules.choosePreset")}
                  onPress={() => setIsPresetPickerOpen(true)}
                />
              </ListGroup>
              {form.formState.errors.existingPresetGuid ? (
                <AppText size="sm" tone="destructive" accessibilityLiveRegion="polite">
                  {t("rules.passes.existingRequired")}
                </AppText>
              ) : null}
            </>
          ) : null}
        </>
      )}
      <OptionSheet
        visible={isPresetPickerOpen}
        title={t("rules.passes.existingLabel")}
        options={otherPresets.map((preset) => ({ value: preset.guid, label: preset.name }))}
        selected={existingPresetGuid ? [existingPresetGuid] : []}
        onSelect={(presetGuid) => {
          setIsPresetPickerOpen(false);
          form.setValue("existingPresetGuid", presetGuid, { shouldValidate: true });
        }}
        onClose={() => setIsPresetPickerOpen(false)}
      />
    </Screen>
  );
}
