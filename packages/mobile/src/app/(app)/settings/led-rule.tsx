import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  LED_RULE_ALL_PIXELS,
  LED_RULE_DEFAULT_DURATION_MS,
  LED_RULE_DURATION_MS_MIN,
  LED_RULE_EVENTS,
  LED_RULE_STEPS_MAX,
  LED_RULE_TOTAL_DURATION_MS_MAX,
  LED_RULE_TRIGGERS,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  defaultLedRuleStep,
  ledRuleFlash,
  ledRuleFormSchema,
  ledRuleTotalDurationMs,
  type LedRule,
  type LedRuleFormValues,
  type LedRuleStep,
  type LedRuleTrigger,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { addLedRule, deleteLedRule, ledRulesQueryOptions, updateLedRule } from "@/features/led-rules/api/led-rules";
import { useLedRulesEnabled, useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { soundClipsQueryOptions } from "@/features/sounds/api/sounds";
import { LedRuleStepEditor } from "@/features/led-rules/components/led-rule-step-editor";
import { LedStepChips } from "@/features/led-rules/components/led-step-chips";
import { LedStripPreview } from "@/features/led-rules/components/led-strip-preview";
import { IconButton } from "@/components/ui/icon-button";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { RuleFormSkeleton } from "@/features/rules/components/rule-form-skeleton";
import { RuleGroupEditor } from "@/features/rules/components/rule-group-editor";
import { createGroup } from "@/features/rules/lib/rules";
import { useDiscardChangesGuard } from "@/features/settings/lib/use-leave-guard";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrg } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { SPACING } from "@/lib/constants/theme";
import { billingQueryOptions } from "@/features/org/api/billing";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

function stepsErrorMessage(errors: FieldErrors<LedRuleFormValues>): string | undefined {
  const steps = errors.steps;
  if (!steps) return undefined;
  if (steps.root?.message) return steps.root.message;
  if (steps.message) return steps.message;
  return Array.from({ length: LED_RULE_STEPS_MAX }, (_, index) => steps[index]?.leds?.message).find(Boolean);
}

export default function LedRuleScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ guid?: string; trigger?: string }>();
  const org = useActiveOrg();
  const orgId = org?.id ?? null;
  const isEnabled = useLedRulesEnabled();
  const withSounds = useSoundAndLightRulesEnabled();
  const copyKey = withSounds ? "settings.ledRules.unified" : "settings.ledRules";
  const sorter = useSorter();
  const { gameGuid, fieldDefinitions, freeformOptions } = useRulesData();
  const rulesOptions = ledRulesQueryOptions(orgId, gameGuid, isEnabled, withSounds);
  const clips = useQuery({ ...soundClipsQueryOptions(orgId), enabled: !!orgId && withSounds }).data ?? [];
  const [soundOpen, setSoundOpen] = useState(false);
  const stepsBeforeLightsOffRef = useRef<LedRuleStep[] | null>(null);
  const rules = useQuery(rulesOptions);
  const existing = params.guid ? rules.data?.find((rule) => rule.guid === params.guid) : undefined;
  const initialTrigger: LedRuleTrigger = params.trigger === "card" && gameGuid ? "card" : "event";
  const [eventOpen, setEventOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [selectedStep, setSelectedStep] = useState(0);
  const [stepOptionsOpen, setStepOptionsOpen] = useState(false);

  const values = useMemo<LedRuleFormValues>(
    () =>
      existing
        ? {
            name: existing.name,
            isEnabled: existing.isEnabled,
            trigger: existing.trigger,
            event: existing.event,
            rules: existing.rules ?? createGroup(fieldDefinitions),
            soundClipGuid: existing.soundClipGuid ?? null,
            steps: existing.steps,
          }
        : {
            name: "",
            isEnabled: true,
            trigger: initialTrigger,
            event: initialTrigger === "event" ? LED_RULE_EVENTS[0] : null,
            rules: createGroup(fieldDefinitions),
            soundClipGuid: null,
            steps: [defaultLedRuleStep()],
          },
    [existing, initialTrigger, fieldDefinitions],
  );
  const form = useForm<LedRuleFormValues>({
    resolver: zodResolver(ledRuleFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const trigger = useWatch({ control: form.control, name: "trigger" });
  const event = useWatch({ control: form.control, name: "event" });
  const steps = useFieldArray({ control: form.control, name: "steps" });
  const watchedSteps = useWatch({ control: form.control, name: "steps" });
  const soundClipGuid = useWatch({ control: form.control, name: "soundClipGuid" });
  const hasLights = !withSounds || (watchedSteps?.length ?? 0) > 0;
  const soundLabel = soundClipGuid
    ? (clips.find((clip) => clip.guid === soundClipGuid)?.name ?? t("settings.ledRules.unified.clipDeleted"))
    : t("settings.ledRules.unified.noSound");
  const setLights = (isOn: boolean) => {
    if (!isOn) stepsBeforeLightsOffRef.current = form.getValues("steps");
    steps.replace(isOn ? (stepsBeforeLightsOffRef.current ?? [defaultLedRuleStep()]) : []);
    setSelectedStep(0);
  };
  const totalMs = ledRuleTotalDurationMs(watchedSteps ?? []);
  const canAddStep =
    steps.fields.length < LED_RULE_STEPS_MAX && totalMs + LED_RULE_DURATION_MS_MIN <= LED_RULE_TOTAL_DURATION_MS_MAX;
  const stepsError = translateFormErrorMessage(t, stepsErrorMessage(form.formState.errors));
  const stepCount = steps.fields.length;
  const shownStep = Math.min(selectedStep, Math.max(stepCount - 1, 0));
  const addStep = () => {
    const previous = watchedSteps?.[watchedSteps.length - 1];
    steps.append({
      ...defaultLedRuleStep(previous?.leds ?? LED_RULE_ALL_PIXELS),
      durationMs: Math.min(LED_RULE_DEFAULT_DURATION_MS, LED_RULE_TOTAL_DURATION_MS_MAX - totalMs),
    });
    setSelectedStep(stepCount);
  };
  const runStepOption = (option: string) => {
    setStepOptionsOpen(false);
    if (option === "earlier") {
      steps.move(shownStep, shownStep - 1);
      setSelectedStep(shownStep - 1);
    } else if (option === "later") {
      steps.move(shownStep, shownStep + 1);
      setSelectedStep(shownStep + 1);
    } else if (option === "remove") {
      steps.remove(shownStep);
      setSelectedStep(Math.max(shownStep - 1, 0));
    }
  };
  const isLoadError = rules.isError && !rules.data;
  const { leaveWithoutGuard } = useDiscardChangesGuard(form.formState.isDirty);

  const finish = (latest: LedRule[]) => {
    void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId], refetchType: "none" });
    void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
    void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
    queryClient.setQueryData(rulesOptions.queryKey, latest);
    leaveWithoutGuard();
  };

  const save = useMutation({
    mutationFn: ({ soundClipGuid: draftSoundClipGuid, ...draft }: LedRuleFormValues) => {
      const input = {
        ...draft,
        ...(withSounds && { soundClipGuid: draftSoundClipGuid }),
        name: draft.name.trim(),
        gameGuid: draft.trigger === "card" ? (gameGuid ?? null) : null,
        event: draft.trigger === "event" ? draft.event : null,
        rules: draft.trigger === "card" ? draft.rules : null,
      };
      return existing
        ? updateLedRule(existing.guid, input, gameGuid, withSounds)
        : addLedRule(input, gameGuid, withSounds);
    },
    onSuccess: (latest, draft) => {
      form.reset(draft);
      finish(latest);
    },
    onError: (err: Error) => setError(err.message || t(`${copyKey}.saveFailed`)),
  });
  const remove = useMutation({
    mutationFn: () => deleteLedRule(existing?.guid ?? "", gameGuid, withSounds),
    onSuccess: (latest) => {
      form.reset(values, DISCARD_RESET_OPTIONS);
      finish(latest);
    },
    onError: (err: Error) => setError(err.message || t(`${copyKey}.saveFailed`)),
  });

  const submit = form.handleSubmit(
    (draft) => {
      setError(null);
      save.mutate(draft);
    },
    (errors) => {
      const invalidStep = Array.from({ length: LED_RULE_STEPS_MAX }, (_, index) => index).find(
        (index) => !!errors.steps?.[index],
      );
      if (invalidStep !== undefined) setSelectedStep(invalidStep);
      setError(
        translateFormErrorMessage(
          t,
          (errors.name ?? errors.event ?? errors.rules)?.message ?? stepsErrorMessage(errors),
        ) ?? t(`${copyKey}.saveFailed`),
      );
    },
  );

  const preview = async () => {
    setPreviewFailed(false);
    const draft = form.getValues();
    const played = await sorter.playLedFlash(
      ledRuleFlash(draft, sorter.device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS),
    );
    setPreviewFailed(!played);
  };

  const confirmDelete = () =>
    Alert.alert(t("settings.ledRules.delete", { name: existing?.name ?? "" }), t(`${copyKey}.deleteConfirm`), [
      { text: t("settings.ledRules.cancel"), style: "cancel" },
      { text: t("cardDetail.remove"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  const changeTrigger = (next: LedRuleTrigger) => {
    form.setValue("trigger", next, { shouldDirty: true });
    if (next === "event" && !form.getValues("event")) form.setValue("event", LED_RULE_EVENTS[0], { shouldDirty: true });
  };

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={existing ? t(`${copyKey}.editTitle`) : t(`${copyKey}.addTitle`)}
        subtitle={t(`${copyKey}.dialogDescription`)}
      />
      <PinnedActionsLayout
        actionsDirection="row"
        actions={
          <>
            {existing ? (
              <Button
                style={{ flex: 1 }}
                variant="destructive"
                icon="trash"
                label={t("cardDetail.remove")}
                loading={remove.isPending}
                disabled={save.isPending}
                onPress={confirmDelete}
              />
            ) : null}
            <Button
              style={{ flex: 1 }}
              size={existing ? "md" : "lg"}
              label={t("settings.ledRules.save")}
              loading={save.isPending}
              disabled={!isEnabled || rules.isLoading || isLoadError || remove.isPending}
              onPress={() => void submit()}
            />
          </>
        }
      >
        {error ? <Callout tone="destructive" title={error} /> : null}
        {!isEnabled ? (
          <Callout tone="info" title={t("settings.ledRules.unavailable")} />
        ) : isLoadError ? (
          <QueryErrorState error={rules.error} onRetry={() => void rules.refetch()} isRetrying={rules.isFetching} />
        ) : rules.isLoading ? (
          <RuleFormSkeleton fields={4} />
        ) : (
          <>
            <Controller
              control={form.control}
              name="name"
              render={({ field }) => (
                <TextField
                  label={t("settings.ledRules.name")}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                  returnKeyType="done"
                />
              )}
            />
            <Controller
              control={form.control}
              name="isEnabled"
              render={({ field }) => (
                <SwitchRow title={t("settings.ledRules.enabled")} value={field.value} onValueChange={field.onChange} />
              )}
            />
            <SettingsSection title={t("settings.ledRules.trigger")}>
              <SegmentedControl
                options={LED_RULE_TRIGGERS.filter((option) => option === "event" || !!gameGuid || trigger === "card").map(
                  (option) => ({ value: option, label: t(`settings.ledRules.triggers.${option}`) }),
                )}
                value={trigger}
                onChange={changeTrigger}
              />
              {trigger === "event" ? (
                <SelectField
                  label={t("settings.ledRules.event")}
                  value={event ? t(`settings.ledRules.events.${event}.title`) : null}
                  placeholder={t("settings.ledRules.eventPlaceholder")}
                  onPress={() => setEventOpen(true)}
                />
              ) : (
                <View style={{ gap: SPACING.sm }}>
                  <AppText weight="medium">{t("settings.ledRules.conditions")}</AppText>
                  <Controller
                    control={form.control}
                    name="rules"
                    render={({ field }) => (
                      <RuleGroupEditor
                        group={field.value}
                        onChange={field.onChange}
                        fieldDefinitions={fieldDefinitions}
                        freeformOptions={freeformOptions}
                      />
                    )}
                  />
                </View>
              )}
            </SettingsSection>

            {withSounds ? (
              <SettingsSection
                title={t("settings.ledRules.unified.sound")}
                description={t("settings.ledRules.unified.soundDescription")}
              >
                <SelectField
                  label={t("settings.ledRules.unified.sound")}
                  value={soundLabel}
                  placeholder={t("settings.ledRules.unified.noSound")}
                  onPress={() => setSoundOpen(true)}
                />
              </SettingsSection>
            ) : null}
            <SettingsSection
              title={t("settings.ledRules.lightsHeading")}
              description={
                !withSounds
                  ? t("settings.ledRules.stepsDescription")
                  : hasLights
                    ? t("settings.ledRules.unified.lightsDescription")
                    : t("settings.ledRules.unified.lightsOff")
              }
            >
              {withSounds ? (
                <SwitchRow
                  title={t("settings.ledRules.unified.lightsSwitch")}
                  value={hasLights}
                  onValueChange={setLights}
                />
              ) : null}
              {hasLights ? (
              <>
              <LedStripPreview steps={watchedSteps ?? []} selectedStep={shownStep} />
              <Button
                variant="secondary"
                icon="sorter"
                label={t("settings.ledRules.playOnSorter")}
                disabled={!sorter.canPlayLedEffects}
                onPress={() => void preview()}
              />
              {!sorter.canControlLeds ? (
                <AppText size="sm" tone="secondary">
                  {t("settings.ledRules.previewOffline")}
                </AppText>
              ) : !sorter.canPlayLedEffects ? (
                <AppText size="sm" tone="secondary">
                  {t("settings.ledRules.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.ledEffects })}
                </AppText>
              ) : null}
              {previewFailed ? (
                <AppText size="sm" tone="destructive" accessibilityRole="alert">
                  {t("settings.ledRules.previewFailed")}
                </AppText>
              ) : null}
              </>
              ) : null}
            </SettingsSection>

            {hasLights && stepCount > 1 ? (
              <LedStepChips
                steps={watchedSteps ?? []}
                selectedStep={shownStep}
                canAddStep={canAddStep}
                onSelect={setSelectedStep}
                onAdd={addStep}
              />
            ) : null}
            {hasLights && stepCount > 1 ? (
              <SectionHeader
                title={t("settings.ledRules.stepTitle", { number: shownStep + 1 })}
                action={
                  <IconButton
                    icon="more"
                    accessibilityLabel={t("settings.ledRules.stepOptions", { number: shownStep + 1 })}
                    onPress={() => setStepOptionsOpen(true)}
                  />
                }
              />
            ) : null}
            {hasLights && steps.fields[shownStep] ? (
              <LedRuleStepEditor
                key={steps.fields[shownStep].id}
                control={form.control}
                index={shownStep}
                ledsError={form.formState.errors.steps?.[shownStep]?.leds?.message}
              />
            ) : null}
            {hasLights && stepCount === 1 ? (
              <View style={{ gap: SPACING.xs }}>
                <Button
                  variant="secondary"
                  icon="plus"
                  label={t("settings.ledRules.addStep")}
                  disabled={!canAddStep}
                  onPress={addStep}
                />
                <AppText size="sm" tone="secondary">
                  {t("settings.ledRules.addStepHint")}
                </AppText>
              </View>
            ) : null}
            {stepsError ? (
              <AppText size="sm" tone="destructive" accessibilityRole="alert">
                {stepsError}
              </AppText>
            ) : null}
          </>
        )}
      </PinnedActionsLayout>
      <OptionSheet
        visible={stepOptionsOpen}
        title={t("settings.ledRules.stepOptions", { number: shownStep + 1 })}
        options={[
          ...(shownStep > 0 ? [{ value: "earlier", label: t("settings.ledRules.moveStepEarlier") }] : []),
          ...(shownStep < stepCount - 1 ? [{ value: "later", label: t("settings.ledRules.moveStepLater") }] : []),
          ...(stepCount > 1 ? [{ value: "remove", label: t("settings.ledRules.removeStep") }] : []),
        ]}
        selected={[]}
        onSelect={runStepOption}
        onClose={() => setStepOptionsOpen(false)}
      />
      <OptionSheet
        visible={soundOpen}
        title={t("settings.ledRules.unified.sound")}
        options={[
          { value: "", label: t("settings.ledRules.unified.noSound") },
          ...clips.map((clip) => ({ value: clip.guid, label: clip.name })),
        ]}
        selected={[soundClipGuid ?? ""]}
        onSelect={(value) => {
          setSoundOpen(false);
          form.setValue("soundClipGuid", value || null, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
        }}
        onClose={() => setSoundOpen(false)}
      />
      <OptionSheet
        visible={eventOpen}
        title={t("settings.ledRules.event")}
        options={LED_RULE_EVENTS.map((option) => ({
          value: option,
          label: t(`settings.ledRules.events.${option}.title`),
          description: t(`settings.ledRules.events.${option}.description`),
        }))}
        selected={event ? [event] : []}
        onSelect={(value) => {
          setEventOpen(false);
          form.setValue("event", value as LedRuleFormValues["event"], { shouldDirty: true });
        }}
        onClose={() => setEventOpen(false)}
      />
    </View>
  );
}
