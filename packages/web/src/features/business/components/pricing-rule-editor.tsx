import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { OptionCard } from "@/components/option-card";
import { PageHeader } from "@/components/page-header";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { deletePricingRule, savePricingRule } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import { usePhonePricing } from "@/features/business/api/use-phone-pricing";
import { PricingRuleCardsStep } from "@/features/business/components/pricing-rule-cards-step";
import { PricingRuleLimitsStep } from "@/features/business/components/pricing-rule-limits-step";
import { PricingRulePriceStep } from "@/features/business/components/pricing-rule-price-step";
import { PricingRuleSummaryCard } from "@/features/business/components/pricing-rule-summary";
import { PricingRuleTestDrawer } from "@/features/business/components/pricing-rule-test-drawer";
import { BusinessTour } from "@/features/business/components/business-tour";
import { PRICING_RULE_EDITOR_TOUR } from "@/features/business/lib/business-tours";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { PRICING_RULE_TEMPLATE_ICONS, PRICING_SELLING_PATH } from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import type { PricingRuleEditorProps } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  FALLBACK_PRICING_RULE_ID,
  formValuesToPricingRule,
  PRICING_RULE_FORM_DEFAULT_VALUES,
  PRICING_RULE_TEMPLATES,
  pricingRuleFormSchema,
  pricingRuleTemplateValues,
  pricingRuleToFormValues,
  type PricingRuleFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2, IconTrash } from "@tabler/icons-react";
import { useEffect, useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function PricingRuleEditor({ ruleId, rule, currency }: PricingRuleEditorProps) {
  const { t } = useTranslation("business");
  const navigate = useNavigate();
  const run = useBusinessAction();
  const formId = useId();
  const nameId = useId();
  const isNew = rule == null;
  const isFallback = ruleId === FALLBACK_PRICING_RULE_ID;
  const [templateKey, setTemplateKey] = useState<string | null>(null);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const form = useForm<PricingRuleFormValues>({
    resolver: zodResolver(pricingRuleFormSchema),
    defaultValues: rule
      ? pricingRuleToFormValues(rule)
      : { ...PRICING_RULE_FORM_DEFAULT_VALUES, name: t("pricingRules.editor.defaultName") },
  });
  const { control } = form;
  const values = useWatch({ control }) as PricingRuleFormValues;
  const previewRule = formValuesToPricingRule(ruleId, { ...PRICING_RULE_FORM_DEFAULT_VALUES, ...values });
  const isMobile = useIsMobile();
  const { canTestCards } = usePhonePricing();
  const testedValues = pricingRuleFormSchema.safeParse({
    ...values,
    name: values.name?.trim() || t("pricingRules.editor.defaultName"),
  });
  const testedRule = testedValues.success
    ? formValuesToPricingRule(
        ruleId,
        isFallback ? { ...testedValues.data, coversAllCards: true, isEnabled: true } : testedValues.data,
      )
    : null;
  const hasErrors = Object.keys(form.formState.errors).length > 0;

  useEffect(() => {
    if (isLeaving) navigate(PRICING_SELLING_PATH);
  }, [isLeaving, navigate]);

  const chooseTemplate = (key: string) => {
    const template = PRICING_RULE_TEMPLATES.find((entry) => entry.key === key);
    if (!template) return;
    setTemplateKey(key);
    form.reset(pricingRuleTemplateValues(template, t(`pricingRules.templates.${key}.name`)), {
      keepDefaultValues: true,
    });
  };

  const submit = async (formValues: PricingRuleFormValues) => {
    const result = await run(
      () =>
        savePricingRule(
          formValuesToPricingRule(ruleId, isFallback ? { ...formValues, coversAllCards: true, isEnabled: true } : formValues),
        ),
      undefined,
      { refreshes: ["pricing", "cards"] },
    );
    if (!result) return;
    toast.success(
      t("pricingRules.editor.saved", {
        name: isFallback ? t("pricingRules.everythingElse") : formValues.name,
      }),
    );
    setIsLeaving(true);
  };

  const remove = async () => {
    setIsDeleting(true);
    const result = await run(() => deletePricingRule(ruleId), undefined, {
      refreshes: ["pricing", "cards"],
    });
    setIsDeleting(false);
    if (!result) return;
    toast.success(t("pricingRules.editor.deleted", { name: rule?.name ?? "" }));
    setIsDeleteOpen(false);
    setIsLeaving(true);
  };

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      <PageHeader
        title={
          isFallback
            ? t("pricingRules.editor.fallbackTitle")
            : isNew
              ? t("pricingRules.editor.newTitle")
              : t("pricingRules.editor.editTitle")
        }
        description={
          isFallback
            ? t("pricingRules.editor.fallbackDescription")
            : t(isMobile ? "pricingRules.editor.phoneDescription" : "pricingRules.editor.description")
        }
        backTo={PRICING_SELLING_PATH}
        backLabel={t("pricingRules.editor.back")}
        maxWidthClassName="max-w-5xl"
        actions={
          <>
            {canTestCards && <PricingRuleTestDrawer ruleId={ruleId} rule={testedRule} isNew={isNew} />}
            {!isNew && !isFallback && !isMobile && (
              <Button variant="outline" onClick={() => setIsDeleteOpen(true)}>
                <IconTrash />
                {t("pricingRules.editor.delete")}
              </Button>
            )}
            {!isMobile && <BusinessTour tour={PRICING_RULE_EDITOR_TOUR} />}
            <Button
              type="submit"
              form={formId}
              disabled={form.formState.isSubmitting}
              data-tour="pricing-rule-save"
            >
              {form.formState.isSubmitting && (
                <IconLoader2 className="animate-spin motion-reduce:animate-none" />
              )}
              {t("pricingRules.editor.save")}
            </Button>
          </>
        }
      />
      <form
        id={formId}
        noValidate
        onSubmit={form.handleSubmit(submit)}
        className="mx-auto grid w-full max-w-5xl gap-4 p-4 md:grid-cols-12 md:px-3"
      >
        <div className="flex min-w-0 flex-col gap-4 md:col-span-8">
          {hasErrors && (
            <div role="alert">
              <Callout variant="error">{t("pricingRules.editor.fixErrors")}</Callout>
            </div>
          )}
          {isNew && (
            <section
              aria-labelledby={`${formId}-templates`}
              data-tour="pricing-rule-templates"
              className="flex flex-col gap-3 rounded-card border bg-card p-4"
            >
              <div className="flex flex-col gap-0.5">
                <h2 id={`${formId}-templates`} className="text-base font-semibold">
                  {t("pricingRules.editor.templatesTitle")}
                </h2>
                <p className="text-sm text-foreground/70">{t("pricingRules.editor.templatesDescription")}</p>
              </div>
              <div
                role="radiogroup"
                aria-labelledby={`${formId}-templates`}
                className="grid gap-2 md:grid-cols-2"
              >
                {PRICING_RULE_TEMPLATES.map((template) => (
                  <OptionCard
                    key={template.key}
                    icon={PRICING_RULE_TEMPLATE_ICONS[template.key]}
                    title={t(`pricingRules.templates.${template.key}.name`)}
                    description={t(`pricingRules.templates.${template.key}.description`)}
                    selected={templateKey === template.key}
                    onSelect={() => chooseTemplate(template.key)}
                  />
                ))}
              </div>
            </section>
          )}
          {isFallback ? (
            <Callout variant="info">{t("pricingRules.editor.fallbackNote")}</Callout>
          ) : (
            <section className="flex flex-col gap-4 rounded-card border bg-card p-4">
              <Controller
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined} data-tour="pricing-rule-name">
                    <FieldLabel htmlFor={nameId}>{t("pricingRules.editor.name")}</FieldLabel>
                    <Input
                      id={nameId}
                      {...field}
                      aria-invalid={fieldState.invalid}
                      aria-describedby={`${nameId}-hint`}
                    />
                    <p id={`${nameId}-hint`} className="text-xs text-foreground/70">
                      {t("pricingRules.editor.nameHint")}
                    </p>
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="isEnabled"
                render={({ field }) => (
                  <div className="flex items-start gap-3" data-tour="pricing-rule-enabled">
                    <Switch
                      id={`${formId}-enabled`}
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-describedby={`${formId}-enabled-hint`}
                    />
                    <div className="flex flex-col gap-0.5">
                      <label htmlFor={`${formId}-enabled`} className="text-control font-medium">
                        {t("pricingRules.editor.enabled")}
                      </label>
                      <p id={`${formId}-enabled-hint`} className="text-xs text-foreground/70">
                        {t("pricingRules.editor.enabledHint")}
                      </p>
                    </div>
                  </div>
                )}
              />
            </section>
          )}
          {!isFallback && <PricingRuleCardsStep control={control} currency={currency} stepNumber={1} />}
          <PricingRulePriceStep control={control} currency={currency} stepNumber={isFallback ? 1 : 2} />
          <PricingRuleLimitsStep control={control} currency={currency} stepNumber={isFallback ? 2 : 3} />
        </div>
        <div className="min-w-0 md:col-span-4">
          <PricingRuleSummaryCard rule={previewRule} className="md:sticky md:top-24" />
        </div>
        {isMobile && !isNew && !isFallback && (
          <Button variant="outline" onClick={() => setIsDeleteOpen(true)}>
            <IconTrash />
            {t("pricingRules.editor.delete")}
          </Button>
        )}
      </form>
      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title={t("pricingRules.editor.deleteTitle", { name: rule?.name ?? "" })}
        description={t("pricingRules.editor.deleteDescription")}
        confirmLabel={t("pricingRules.editor.delete")}
        cancelLabel={t("actions.cancel")}
        isPending={isDeleting}
        destructive
        onConfirm={() => void remove()}
      />
      <UnsavedChangesGuard
        isDirty={form.formState.isDirty && !isLeaving}
        onDiscard={() => form.reset()}
      />
    </div>
  );
}
