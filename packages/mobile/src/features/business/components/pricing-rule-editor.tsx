import { zodResolver } from "@hookform/resolvers/zod";
import {
  FALLBACK_PRICING_RULE_ID,
  formValuesToPricingRule,
  PRICING_RULE_FORM_DEFAULT_VALUES,
  PRICING_RULE_TEMPLATES,
  pricingRuleFormSchema,
  pricingRuleTemplateValues,
  pricingRuleToFormValues,
  type PricingRuleFormValues,
  type PricingRuleTemplate,
} from "@magic-vault/shared";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import { deletePricingRule, savePricingRule } from "@/features/business/api/pricing-rules";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { PricingRuleCardsStep } from "@/features/business/components/pricing-rule-cards-step";
import { PricingRuleLimitsStep } from "@/features/business/components/pricing-rule-limits-step";
import { PricingRulePriceStep } from "@/features/business/components/pricing-rule-price-step";
import { PricingRuleTester } from "@/features/business/components/pricing-rule-tester";
import { useDiscardChangesGuard } from "@/features/settings/lib/use-leave-guard";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { PRICING_RULE_TEMPLATE_ICONS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { PricingRuleEditorProps } from "@/lib/interfaces/business";

export function PricingRuleEditor({ ruleId, rule: savedRule, currency }: PricingRuleEditorProps) {
  const { t } = useTranslation();
  const { run } = useBusinessAction();
  const { showToast } = useToast();
  const { canTestCards } = useMobilePricing();
  const [rule] = useState(savedRule);
  const isNew = rule === null;
  const isFallback = ruleId === FALLBACK_PRICING_RULE_ID;
  const [isChoosingTemplate, setIsChoosingTemplate] = useState(isNew);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const defaultName = t("business.pricingRules.editor.defaultName");
  const form = useForm<PricingRuleFormValues>({
    resolver: zodResolver(pricingRuleFormSchema),
    defaultValues: rule
      ? pricingRuleToFormValues(rule)
      : { ...PRICING_RULE_FORM_DEFAULT_VALUES, name: defaultName },
  });
  const { control } = form;
  const values = useWatch({ control }) as PricingRuleFormValues;
  const { leaveWithoutGuard } = useDiscardChangesGuard(form.formState.isDirty && !isDeleting);
  const testedRule = useMemo(() => {
    const parsed = pricingRuleFormSchema.safeParse({ ...values, name: values.name?.trim() || defaultName });
    if (!parsed.success) return null;
    return formValuesToPricingRule(
      ruleId,
      isFallback ? { ...parsed.data, coversAllCards: true, isEnabled: true } : parsed.data,
    );
  }, [values, defaultName, ruleId, isFallback]);

  const chooseTemplate = (template: PricingRuleTemplate) => {
    const name =
      template.key === "scratch" ? defaultName : t(`business.pricingRules.templates.${template.key}.name`);
    form.reset(pricingRuleTemplateValues(template, name), { keepDefaultValues: true });
    setIsChoosingTemplate(false);
  };

  const save = form.handleSubmit(
    async (formValues) => {
      setIsSaving(true);
      const isSaved = await run(
        () =>
          savePricingRule(
            formValuesToPricingRule(
              ruleId,
              isFallback ? { ...formValues, coversAllCards: true, isEnabled: true } : formValues,
            ),
          ),
        t("business.pricingRules.editor.saved", {
          name: isFallback ? t("business.pricingRules.everythingElse") : formValues.name,
        }),
      );
      setIsSaving(false);
      if (isSaved) leaveWithoutGuard();
    },
    () => {
      const message = t("business.pricingRules.editor.fixErrors");
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "destructive" });
    },
  );

  const remove = async () => {
    setIsDeleting(true);
    const isDeleted = await run(
      () => deletePricingRule(ruleId),
      t("business.pricingRules.editor.deleted", { name: rule?.name ?? "" }),
    );
    setIsDeleting(false);
    if (isDeleted) leaveWithoutGuard();
  };

  const confirmRemove = () =>
    Alert.alert(
      t("business.pricingRules.editor.deleteTitle", { name: rule?.name ?? "" }),
      t("business.pricingRules.editor.deleteDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("business.pricingRules.editor.delete"),
          style: "destructive",
          onPress: () => void remove(),
        },
      ],
    );

  const title = isFallback
    ? t("business.pricingRules.editor.fallbackTitle")
    : isNew
      ? t("business.pricingRules.editor.newTitle")
      : t("business.pricingRules.editor.editTitle");

  if (isChoosingTemplate) {
    return (
      <Screen header={<PageHeader title={title} onBack={() => router.back()} />}>
        <SettingsSection
          title={t("business.pricingRules.editor.templatesTitle")}
          description={t("business.pricingRules.editor.templatesDescription")}
        >
          <ListGroup>
            {PRICING_RULE_TEMPLATES.map((template) => (
              <ListRow
                key={template.key}
                icon={PRICING_RULE_TEMPLATE_ICONS[template.key]}
                title={t(`business.pricingRules.templates.${template.key}.name`)}
                subtitle={t(`business.pricingRules.templates.${template.key}.description`)}
                subtitleNumberOfLines={3}
                onPress={() => chooseTemplate(template)}
              />
            ))}
          </ListGroup>
        </SettingsSection>
      </Screen>
    );
  }

  return (
    <Screen
      header={<PageHeader title={title} onBack={() => router.back()} />}
      footer={
        <>
          {canTestCards ? <PricingRuleTester ruleId={ruleId} rule={testedRule} isNew={isNew} /> : null}
          <Button
            size="lg"
            label={t("business.pricingRules.editor.save")}
            loading={isSaving}
            disabled={isDeleting}
            onPress={() => void save()}
          />
        </>
      }
    >
      <AppText size="sm" tone="secondary">
        {isFallback
          ? t("business.pricingRules.editor.fallbackDescription")
          : t("business.pricingRules.editor.description")}
      </AppText>
      {isFallback ? (
        <Callout tone="info" title={t("business.pricingRules.editor.fallbackNote")} />
      ) : (
        <Surface style={{ gap: SPACING.md }}>
          <Controller
            control={control}
            name="name"
            render={({ field, fieldState }) => (
              <TextField
                label={t("business.pricingRules.editor.name")}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                returnKeyType="done"
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={control}
            name="isEnabled"
            render={({ field }) => (
              <SwitchRow
                title={t("business.pricingRules.editor.enabled")}
                description={t("business.pricingRules.editor.enabledHint")}
                value={field.value}
                onValueChange={field.onChange}
              />
            )}
          />
        </Surface>
      )}
      {isFallback ? null : <PricingRuleCardsStep control={control} currency={currency} stepNumber={1} />}
      <PricingRulePriceStep control={control} currency={currency} stepNumber={isFallback ? 1 : 2} />
      <PricingRuleLimitsStep control={control} currency={currency} stepNumber={isFallback ? 2 : 3} />
      {isNew || isFallback ? null : (
        <Button
          label={t("business.pricingRules.editor.delete")}
          variant="destructive"
          icon="trash"
          loading={isDeleting}
          disabled={isSaving}
          onPress={confirmRemove}
        />
      )}
    </Screen>
  );
}
