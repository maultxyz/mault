import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { RuleGroupEditor } from "@/features/bins/components/rule-group-editor";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { useDevice } from "@/features/calibration/api/use-device";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  addLedRule,
  ledRulesQueryOptions,
  updateLedRule,
} from "@/features/led-rules/api/led-rules";
import { LedLightShowEditor } from "@/features/led-rules/components/led-light-show-editor";
import { useSorterLeds } from "@/features/scanner/api/use-sorter-leds";
import type { LedRuleDialogProps } from "@/lib/interfaces/led-rules";
import { emptyRuleGroup } from "@/lib/rule-groups";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  LED_RULE_EVENTS,
  LED_RULE_TRIGGERS,
  ledRuleFlash,
  ledRuleFormSchema,
  SORTER_LED_DEFAULT_BRIGHTNESS,
  defaultLedRuleStep,
  type LedRule,
  type LedRuleFormValues,
  type LedRuleInput,
  type LedRuleStep,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { useTranslation } from "react-i18next";

function emptyValues(
  rule: LedRule | null,
  trigger: LedRuleDialogProps["trigger"],
): LedRuleFormValues {
  return {
    name: rule?.name ?? "",
    isEnabled: rule?.isEnabled ?? true,
    trigger: rule?.trigger ?? trigger,
    event: rule?.event ?? null,
    rules: rule?.rules ?? emptyRuleGroup(),
    steps: rule?.steps ?? [defaultLedRuleStep()],
  };
}

export function LedRuleDialog({
  open,
  onOpenChange,
  rule,
  trigger,
  gameGuid,
}: LedRuleDialogProps) {
  const { t } = useTranslation("led-rules");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const device = useDevice();
  const { isConnected, canPlayEffects, playFlash } = useSorterLeds();
  const conditionsLabelId = useId();
  const whenHeadingId = useId();
  const lightsHeadingId = useId();
  const [selectedStep, setSelectedStep] = useState(0);
  const eventFieldRef = useRef<HTMLDivElement>(null);
  const conditionsFieldRef = useRef<HTMLDivElement>(null);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LedRuleFormValues>({
    resolver: zodResolver(ledRuleFormSchema),
    defaultValues: emptyValues(rule, trigger),
  });
  const currentTrigger = useWatch({ control, name: "trigger" });
  const currentEvent = useWatch({ control, name: "event" });

  useEffect(() => {
    if (!open) return;
    reset(emptyValues(rule, trigger));
    setSelectedStep(0);
  }, [open, rule, trigger, reset]);

  const save = useMutation({
    mutationFn: (input: LedRuleInput) =>
      rule ? updateLedRule(rule.guid, input) : addLedRule(input),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("ruleDialog.saveFailed"));
        return;
      }
      queryClient.setQueryData(
        ledRulesQueryOptions(activeOrg?.id, gameGuid).queryKey,
        result.data,
      );
      void queryClient.invalidateQueries({
        queryKey: billingQueryOptions(activeOrg?.id).queryKey,
      });
      onOpenChange(false);
    },
    onError: () => toast.error(t("ruleDialog.saveFailed")),
  });

  const onSubmit = (values: LedRuleFormValues) =>
    save.mutate({
      name: values.name,
      isEnabled: values.isEnabled,
      trigger: values.trigger,
      gameGuid: values.trigger === "card" ? (gameGuid ?? null) : null,
      event: values.trigger === "event" ? values.event : null,
      rules: values.trigger === "card" ? values.rules : null,
      steps: values.steps,
    });

  const onInvalid = (invalid: FieldErrors<LedRuleFormValues>) => {
    const invalidWhenField = invalid.event ? eventFieldRef : invalid.rules ? conditionsFieldRef : null;
    if (!invalid.name && invalidWhenField) {
      setTimeout(() =>
        invalidWhenField.current
          ?.querySelector<HTMLElement>("button:not(:disabled), input:not(:disabled)")
          ?.focus(),
      );
      return;
    }
    const stepErrors = invalid.steps;
    if (!Array.isArray(stepErrors)) return;
    const firstInvalidStep = stepErrors.findIndex(Boolean);
    if (firstInvalidStep >= 0) setSelectedStep(firstInvalidStep);
  };

  const playOnSorter = async (steps: LedRuleStep[]) => {
    const played = await playFlash(
      ledRuleFlash({ steps }, device?.ledBrightness ?? SORTER_LED_DEFAULT_BRIGHTNESS),
    );
    if (!played) toast.error(t("ruleDialog.previewFailed"));
  };

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          className="flex flex-col gap-5 md:gap-4"
        >
          <DialogHeader>
            <DialogTitle>
              {rule ? t("ruleDialog.editTitle") : t("ruleDialog.addTitle")}
            </DialogTitle>
            <DialogDescription>{t("ruleDialog.description")}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field data-invalid={!!errors.name} className="flex-1">
              <Label htmlFor="led-rule-name">{t("ruleDialog.name")}</Label>
              <Input id="led-rule-name" {...register("name")} />
              <FieldError errors={[errors.name]} />
            </Field>
            <Controller
              control={control}
              name="isEnabled"
              render={({ field }) => (
                <Label className="flex items-center gap-2 sm:pb-2">
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                  {t("ruleDialog.enabled")}
                </Label>
              )}
            />
          </div>

          <section aria-labelledby={whenHeadingId} className="flex flex-col gap-3 md:gap-2">
            <h3 id={whenHeadingId} className="text-sm font-semibold">
              {t("ruleDialog.whenHeading")}
            </h3>
            <Controller
              control={control}
              name="trigger"
              render={({ field }) => (
                <ResponsiveSegmented
                  label={t("ruleDialog.whenHeading")}
                  value={field.value}
                  onChange={field.onChange}
                  items={LED_RULE_TRIGGERS.filter(
                    (option) => option === "event" || !!gameGuid,
                  ).map((option) => ({ key: option, label: t(`triggers.${option}`) }))}
                />
              )}
            />
            <div hidden={currentTrigger !== "event"}>
              <Field ref={eventFieldRef} data-invalid={!!errors.event}>
                <Label>{t("ruleDialog.event")}</Label>
                <Controller
                  control={control}
                  name="event"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? ""}
                      onValueChange={(value) => field.onChange(value || null)}
                    >
                      <SelectTrigger aria-label={t("ruleDialog.event")}>
                        <SelectValue placeholder={t("ruleDialog.eventPlaceholder")}>
                          {field.value ? t(`events.${field.value}.label`) : null}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {LED_RULE_EVENTS.map((event) => (
                          <SelectItem key={event} value={event}>
                            {t(`events.${event}.label`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {currentEvent && (
                  <p className="text-xs text-foreground/70">
                    {t(`events.${currentEvent}.description`)}
                  </p>
                )}
                <FieldError errors={[errors.event]} />
              </Field>
            </div>
            <div hidden={currentTrigger !== "card"}>
              <Field
                ref={conditionsFieldRef}
                data-invalid={!!errors.rules}
                aria-labelledby={conditionsLabelId}
              >
                <Label id={conditionsLabelId}>{t("ruleDialog.conditions")}</Label>
                <Controller
                  control={control}
                  name="rules"
                  render={({ field }) => (
                    <RuleGroupEditor group={field.value} onChange={field.onChange} />
                  )}
                />
                <FieldError errors={[errors.rules]} />
              </Field>
            </div>
          </section>

          <section aria-labelledby={lightsHeadingId} className="flex flex-col gap-3 md:gap-2">
            <h3 id={lightsHeadingId} className="text-sm font-semibold">
              {t("ruleDialog.lightsHeading")}
            </h3>
            <LedLightShowEditor
              control={control}
              errors={errors.steps}
              selectedStep={selectedStep}
              onSelectStep={setSelectedStep}
              canPlayOnSorter={canPlayEffects}
              showFirmwareNote={isConnected && !canPlayEffects}
              onPlayOnSorter={(steps) => void playOnSorter(steps)}
            />
          </section>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              {t("ruleDialog.cancel")}
            </DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {t("ruleDialog.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
