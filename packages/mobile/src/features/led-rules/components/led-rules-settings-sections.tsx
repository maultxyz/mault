import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  FIRMWARE_FEATURE_MIN_VERSIONS,
  isEventLedRuleShadowed,
  type LedRule,
  ledRuleTotalDurationMs,
} from "@magic-vault/shared";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useLedRulesTransferEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { useLedRulesTransfer } from "@/features/led-rules/api/use-led-rules-transfer";
import { ledStepText } from "@/features/led-rules/lib/led-step-text";
import { summarizeRulesPlainly } from "@/features/rules/lib/rules";
import { RuleEnabledSwitch } from "@/features/settings/components/rule-enabled-switch";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSorter } from "@/features/sorter/api/use-sorter";
import type { LedRulesSettingsSectionsProps } from "@/lib/interfaces/led-rules";

export function LedRulesSettingsSections({ settings }: LedRulesSettingsSectionsProps) {
  const { t } = useTranslation();
  const sorter = useSorter();
  const [ruleActions, setRuleActions] = useState<LedRule | null>(null);
  const {
    orderedRules,
    rulesQuery,
    atRuleLimit,
    atLightRuleLimit,
    ruleLimit,
    atSoundRuleLimit,
    soundRuleLimit,
    collection,
    gameGuid,
    withSounds,
    clips,
    fieldDefinitions,
  } = settings;
  const copyKey = withSounds ? "settings.ledRules.unified" : "settings.ledRules";
  const eventRules = orderedRules.filter((rule) => rule.trigger === "event");
  const cardRules = orderedRules.filter((rule) => rule.trigger === "card");
  const canTransferRules = useLedRulesTransferEnabled();
  const transfer = useLedRulesTransfer(rulesQuery.data ?? [], gameGuid, collection?.game?.key ?? null, withSounds);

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
      Alert.alert(t("settings.ledRules.delete", { name: rule.name }), t(`${copyKey}.deleteConfirm`), [
        { text: t("settings.ledRules.cancel"), style: "cancel" },
        { text: t("cardDetail.remove"), style: "destructive", onPress: () => settings.removeRule(rule.guid) },
      ]);
    }
  };

  const stepSummary = (rule: LedRule) => {
    const [step] = rule.steps;
    if (!step) return null;
    return rule.steps.length === 1
      ? ledStepText(t, step)
      : t("settings.ledRules.stepsSummary", {
          count: rule.steps.length,
          seconds: ledRuleTotalDurationMs(rule.steps) / 1000,
        });
  };

  const soundSummary = (rule: LedRule) => {
    if (!withSounds || (rule.steps.length > 0 && !rule.soundClipGuid)) return null;
    const clip = clips.find((candidate) => candidate.guid === rule.soundClipGuid);
    return clip ? t("settings.ledRules.unified.plays", { clip: clip.name }) : t("settings.ledRules.unified.clipDeleted");
  };

  const ruleSubtitle = (rule: LedRule, rulesInSection: LedRule[]) =>
    [
      rule.trigger === "event"
        ? t(`settings.ledRules.events.${rule.event ?? "attention"}.title`)
        : rule.rules
          ? summarizeRulesPlainly(rule.rules, fieldDefinitions, t)
          : null,
      soundSummary(rule),
      stepSummary(rule),
      isEventLedRuleShadowed(rule, rulesInSection, settings.isRuleEnabled) ? t("settings.ledRules.shadowed") : null,
    ]
      .filter(Boolean)
      .join(" · ");

  const renderRule = (rule: LedRule, _index: number, rulesInSection: LedRule[]) => (
    <ListRow
      key={rule.guid}
      title={rule.name}
      subtitle={ruleSubtitle(rule, rulesInSection)}
      subtitleNumberOfLines={3}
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
      {atLightRuleLimit && ruleLimit !== null ? (
        <Callout tone="info" title={t("settings.ledRules.limitReached", { count: ruleLimit })} />
      ) : null}
      {atSoundRuleLimit && soundRuleLimit !== null ? (
        <Callout tone="info" title={t("settings.ledRules.unified.soundLimitReached", { count: soundRuleLimit })} />
      ) : null}
      {sorter.canControlLeds && !sorter.canPlayLedEffects ? (
        <Callout
          tone="info"
          title={t("settings.ledRules.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.ledEffects })}
        />
      ) : null}

      <SettingsSection title={t("settings.ledRules.eventsHeading")} description={t(`${copyKey}.eventsDescription`)}>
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
            ? t(`${copyKey}.cardsDescription`, { game: collection.game.name })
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

      {canTransferRules ? (
        <SettingsSection
          title={t("settings.ledRules.transfer.heading")}
          description={t("settings.ledRules.transfer.description")}
        >
          <ListGroup>
            <ListRow
              icon="copy"
              title={t("settings.ledRules.transfer.copy")}
              disabled={!transfer.canExport}
              onPress={transfer.copy}
            />
            <ListRow
              icon="share"
              title={t("settings.ledRules.transfer.export")}
              disabled={!transfer.canExport}
              onPress={transfer.share}
            />
            <ListRow
              icon="upload"
              title={t(transfer.isImporting ? "settings.ledRules.transfer.importing" : "settings.ledRules.transfer.import")}
              disabled={!rulesQuery.data || atLightRuleLimit || transfer.isImporting}
              onPress={transfer.importFile}
            />
          </ListGroup>
        </SettingsSection>
      ) : null}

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
