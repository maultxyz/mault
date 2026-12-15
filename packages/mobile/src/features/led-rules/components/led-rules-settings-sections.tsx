import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { FIRMWARE_FEATURE_MIN_VERSIONS, type LedRule, ledRuleTotalDurationMs } from "@magic-vault/shared";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { ledStepText } from "@/features/led-rules/lib/led-step-text";
import { RuleEnabledSwitch } from "@/features/settings/components/rule-enabled-switch";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSorter } from "@/features/sorter/api/use-sorter";
import type { LedRulesSettingsSectionsProps } from "@/lib/interfaces/led-rules";

export function LedRulesSettingsSections({ settings }: LedRulesSettingsSectionsProps) {
  const { t } = useTranslation();
  const sorter = useSorter();
  const [ruleActions, setRuleActions] = useState<LedRule | null>(null);
  const { orderedRules, rulesQuery, atRuleLimit, ruleLimit, collection, gameGuid } = settings;
  const eventRules = orderedRules.filter((rule) => rule.trigger === "event");
  const cardRules = orderedRules.filter((rule) => rule.trigger === "card");

  const openRule = (rule?: LedRule, trigger?: LedRule["trigger"]) =>
    router.push({
      pathname: "/settings/led-rule",
      params: rule ? { guid: rule.guid } : { trigger: trigger ?? "event" },
    });

  const runRuleAction = (action: string) => {
    const rule = ruleActions;
    setRuleActions(null);
    if (!rule) return;
    if (action === "edit") openRule(rule);
    else if (action === "move-up") settings.move(rule, -1);
    else if (action === "move-down") settings.move(rule, 1);
    else if (action === "delete") {
      Alert.alert(t("settings.ledRules.delete", { name: rule.name }), t("settings.ledRules.deleteConfirm"), [
        { text: t("settings.ledRules.cancel"), style: "cancel" },
        { text: t("cardDetail.remove"), style: "destructive", onPress: () => settings.removeRule(rule.guid) },
      ]);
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
          value={settings.isRuleEnabled(rule)}
          onValueChange={(value) => settings.setRuleEnabled(rule, value)}
        />
      }
    />
  );

  const actionGroup = ruleActions ? (ruleActions.trigger === "event" ? eventRules : cardRules) : [];
  const actionIndex = ruleActions ? actionGroup.findIndex((rule) => rule.guid === ruleActions.guid) : -1;

  return (
    <>
      {settings.message ? <Callout tone={settings.message.tone} title={settings.message.text} /> : null}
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
    </>
  );
}
