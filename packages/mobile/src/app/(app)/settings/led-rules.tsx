import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  ledRulesDraftFormSchema,
  type LedRule,
  type LedRulesDraftFormValues,
  ledRuleTotalDurationMs,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import {
  deleteLedRule,
  ledRuleInputOf,
  ledRulesQueryOptions,
  reorderLedRules,
  updateLedRule,
} from "@/features/led-rules/api/led-rules";
import { useLedRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { moveLedRuleWithinTrigger, orderLedRules, toLedRulesDraft } from "@/features/led-rules/lib/led-rules-draft";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { RuleEnabledSwitch } from "@/features/settings/components/rule-enabled-switch";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrg } from "@/hooks/use-org";
import { billingQueryOptions } from "@/features/org/api/billing";
import { ledStepText } from "@/features/led-rules/lib/led-step-text";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export default function LedRulesSettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const orgId = org?.id ?? null;
  const isEnabled = useLedRulesEnabled();
  const sorter = useSorter();
  const { collection, gameGuid } = useRulesData();
  const rulesOptions = ledRulesQueryOptions(orgId, gameGuid, isEnabled);
  const rulesQuery = useQuery(rulesOptions);
  const rules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data]);
  const billing = useQuery(billingQueryOptions(orgId)).data;
  const ruleLimit = billing?.maxLedRules ?? null;
  const atRuleLimit = ruleLimit !== null && (billing?.ledRuleCount ?? 0) >= ruleLimit;
  const isLoadError = rulesQuery.isError && !rulesQuery.data;
  const [message, setMessage] = useState<{ tone: "success" | "destructive"; text: string } | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [ruleActions, setRuleActions] = useState<LedRule | null>(null);

  const values = useMemo(() => toLedRulesDraft(rules), [rules]);
  const form = useForm<LedRulesDraftFormValues>({
    resolver: zodResolver(ledRulesDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const order = useWatch({ control: form.control, name: "order" });
  const enabled = useWatch({ control: form.control, name: "enabled" });
  const orderedRules = useMemo(() => orderLedRules(rules, order ?? []), [rules, order]);
  const eventRules = orderedRules.filter((rule) => rule.trigger === "event");
  const cardRules = orderedRules.filter((rule) => rule.trigger === "card");

  const removeRule = useMutation({
    mutationFn: deleteLedRule,
    onSuccess: (latest) => queryClient.setQueryData(rulesOptions.queryKey, latest),
    onError: () => setMessage({ tone: "destructive", text: t("settings.ledRules.saveFailed") }),
  });

  const openRule = (rule?: LedRule, trigger?: LedRule["trigger"]) =>
    router.push({
      pathname: "/settings/led-rule",
      params: rule ? { guid: rule.guid } : { trigger: trigger ?? "event" },
    });

  const move = (rule: LedRule, offset: number) =>
    form.setValue("order", moveLedRuleWithinTrigger(orderedRules, rule.guid, offset), { shouldDirty: true });

  const runRuleAction = (action: string) => {
    const rule = ruleActions;
    setRuleActions(null);
    if (!rule) return;
    if (action === "edit") openRule(rule);
    else if (action === "move-up") move(rule, -1);
    else if (action === "move-down") move(rule, 1);
    else if (action === "delete") {
      Alert.alert(t("settings.ledRules.delete", { name: rule.name }), t("settings.ledRules.deleteConfirm"), [
        { text: t("settings.ledRules.cancel"), style: "cancel" },
        { text: t("cardDetail.remove"), style: "destructive", onPress: () => removeRule.mutate(rule.guid) },
      ]);
    }
  };

  const submit = async (draft: LedRulesDraftFormValues) => {
    setSaveError(false);
    try {
      let latest: LedRule[] | null = null;
      for (const rule of rules) {
        const next = draft.enabled[rule.guid];
        if (next === undefined || next === rule.isEnabled) continue;
        latest = await updateLedRule(rule.guid, ledRuleInputOf(rule, next));
      }
      const nextOrder = orderLedRules(rules, draft.order).map((rule) => rule.guid);
      if (nextOrder.some((guid, index) => guid !== rules[index]?.guid)) {
        latest = await reorderLedRules(gameGuid, nextOrder);
      }
      if (latest) {
        queryClient.setQueryData(rulesOptions.queryKey, latest);
        form.reset(toLedRulesDraft(latest));
      } else {
        form.reset(draft);
      }
      setMessage({ tone: "success", text: t("settings.ledRules.saved") });
    } catch {
      setSaveError(true);
      void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId] });
    }
  };

  const stepSummary = (rule: LedRule) => {
    const [step] = rule.steps;
    return rule.steps.length === 1 && step
      ? ledStepText(t, step)
      : t("settings.ledRules.stepsSummary", {
          count: rule.steps.length,
          seconds: ledRuleTotalDurationMs(rule.steps) / 1000,
        });
  };

  const ruleSubtitle = (rule: LedRule) =>
    [
      rule.trigger === "event" ? t(`settings.ledRules.events.${rule.event ?? "attention"}.title`) : null,
      stepSummary(rule),
    ]
      .filter(Boolean)
      .join(" · ");

  const renderRule = (rule: LedRule) => (
    <ListRow
      key={rule.guid}
      title={rule.name}
      subtitle={ruleSubtitle(rule)}
      onPress={() => openRule(rule)}
      onLongPress={() => setRuleActions(rule)}
      longPressLabel={t("settings.ledRules.edit", { name: rule.name })}
      rightIsInteractive
      right={
        <RuleEnabledSwitch
          accessibilityLabel={`${t("settings.ledRules.enabled")}, ${rule.name}`}
          value={enabled?.[rule.guid] ?? rule.isEnabled}
          onValueChange={(value) => form.setValue(`enabled.${rule.guid}`, value, { shouldDirty: true })}
        />
      }
    />
  );

  const actionGroup = ruleActions ? (ruleActions.trigger === "event" ? eventRules : cardRules) : [];
  const actionIndex = ruleActions ? actionGroup.findIndex((rule) => rule.guid === ruleActions.guid) : -1;

  if (!isEnabled) {
    return (
      <SettingsPage title={t("settings.sections.ledRules.title")}>
        <EmptyState icon="adjust" title={t("settings.ledRules.unavailable")} />
      </SettingsPage>
    );
  }

  return (
    <SettingsPage
      title={t("settings.sections.ledRules.title")}
      isLoading={rulesQuery.isLoading}
      isLoadError={isLoadError}
      isRetryingLoad={rulesQuery.isFetching}
      onRetryLoad={() => void rulesQuery.refetch()}
      isDirty={!isLoadError && form.formState.isDirty}
      isSaving={form.formState.isSubmitting}
      saveError={saveError}
      onSave={() => void form.handleSubmit(submit)()}
      onDiscard={() => form.reset(values, DISCARD_RESET_OPTIONS)}
    >
      <AppText size="sm" tone="secondary">
        {t("settings.ledRules.subtitle")}
      </AppText>
      {message ? <Callout tone={message.tone} title={message.text} /> : null}
      {atRuleLimit && ruleLimit !== null ? (
        <Callout tone="info" title={t("settings.ledRules.limitReached", { count: ruleLimit })} />
      ) : null}
      {sorter.canControlLeds && !sorter.canPlayLedEffects ? (
        <Callout
          tone="info"
          title={t("settings.ledRules.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.ledEffects })}
        />
      ) : null}

      <SettingsSection title={t("settings.ledRules.eventsHeading")} description={t("settings.ledRules.eventsDescription")}>
        {rulesQuery.data && eventRules.length === 0 ? (
          <EmptyState icon="bell" title={t("settings.ledRules.eventsEmpty")} />
        ) : null}
        <ListGroup>
          {eventRules.map(renderRule)}
          <ListRow icon="plus" title={t("settings.ledRules.addEvent")} disabled={atRuleLimit} onPress={() => openRule(undefined, "event")} />
        </ListGroup>
      </SettingsSection>

      <SettingsSection
        title={t("settings.ledRules.cardsHeading")}
        description={
          collection?.game
            ? t("settings.ledRules.cardsDescription", { game: collection.game.name })
            : t("settings.ledRules.cardsNoGame")
        }
      >
        {gameGuid ? (
          <>
            {rulesQuery.data && cardRules.length === 0 ? (
              <EmptyState icon="scan" title={t("settings.ledRules.cardsEmpty")} />
            ) : null}
            <ListGroup>
              {cardRules.map(renderRule)}
              <ListRow icon="plus" title={t("settings.ledRules.addCard")} disabled={atRuleLimit} onPress={() => openRule(undefined, "card")} />
            </ListGroup>
          </>
        ) : null}
      </SettingsSection>

      <OptionSheet
        visible={!!ruleActions}
        title={ruleActions?.name ?? ""}
        options={[
          { value: "edit", label: t("settings.ledRules.edit", { name: ruleActions?.name ?? "" }) },
          ...(actionIndex > 0 ? [{ value: "move-up", label: t("settings.ledRules.moveUp") }] : []),
          ...(actionIndex >= 0 && actionIndex < actionGroup.length - 1
            ? [{ value: "move-down", label: t("settings.ledRules.moveDown") }]
            : []),
          { value: "delete", label: t("settings.ledRules.delete", { name: ruleActions?.name ?? "" }) },
        ]}
        selected={[]}
        onSelect={runRuleAction}
        onClose={() => setRuleActions(null)}
      />
    </SettingsPage>
  );
}
