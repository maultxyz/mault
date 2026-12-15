import { EmptyState } from "@/components/empty-state";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Switch } from "@/components/ui/switch";
import { RuleSummary } from "@/features/bins/components/rule-summary";
import { LedRuleListSkeleton } from "@/features/led-rules/components/led-rule-skeletons";
import { LedRuleStepsSummary } from "@/features/led-rules/components/led-rule-steps-summary";
import type { LedRuleSectionProps } from "@/lib/interfaces/led-rules";
import {
  IconArrowDown,
  IconArrowUp,
  IconBulb,
  IconMusic,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { isEventLedRuleShadowed, type LedRule } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function LedRuleSection({
  trigger,
  rules,
  withSounds,
  clips,
  isLoading,
  isLocked,
  canAdd,
  isEnabled,
  onEnabledChange,
  onMove,
  onAdd,
  onEdit,
  onDelete,
}: LedRuleSectionProps) {
  const { t } = useTranslation("led-rules");
  const sectionKey = withSounds ? `unified.sections.${trigger}` : `sections.${trigger}`;
  const soundText = (rule: LedRule) => {
    if (!withSounds || (rule.steps.length > 0 && !rule.soundClipGuid)) return null;
    const clip = clips.find((candidate) => candidate.guid === rule.soundClipGuid);
    return clip ? t("unified.plays", { clip: clip.name }) : t("unified.clipDeleted");
  };

  return (
    <SettingsSection
      heading={t(`sections.${trigger}.heading`)}
      description={t(`${sectionKey}.description`)}
      action={
        <Button onClick={onAdd} disabled={!canAdd}>
          <IconPlus />
          {t(`sections.${trigger}.add`)}
        </Button>
      }
    >
      {isLoading && <LedRuleListSkeleton />}
      {!isLoading && rules.length === 0 && (
        <EmptyState size="compact" icon={IconBulb} title={t(`sections.${trigger}.empty`)} />
      )}
      <ol className="flex flex-col divide-y divide-border empty:hidden">
        {rules.map((rule, index) => (
          <li key={rule.guid} className="flex items-center gap-3 px-3 py-2">
            <ButtonGroup orientation="vertical" className="shrink-0">
              <Button
                size="icon"
                variant="outline"
                disabled={index === 0 || isLocked}
                aria-label={t("rules.moveUp", { name: rule.name })}
                title={t("rules.moveUp", { name: rule.name })}
                onClick={() => onMove(rule, -1)}
              >
                <IconArrowUp />
              </Button>
              <Button
                size="icon"
                variant="outline"
                disabled={index === rules.length - 1 || isLocked}
                aria-label={t("rules.moveDown", { name: rule.name })}
                title={t("rules.moveDown", { name: rule.name })}
                onClick={() => onMove(rule, 1)}
              >
                <IconArrowDown />
              </Button>
            </ButtonGroup>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{rule.name}</p>
              {soundText(rule) && (
                <p className="flex min-w-0 items-center gap-1.5 text-sm text-foreground/70">
                  <IconMusic aria-hidden className="size-4 shrink-0" />
                  <span className="truncate">{soundText(rule)}</span>
                </p>
              )}
              <LedRuleStepsSummary steps={rule.steps} />
              {rule.trigger === "event" && rule.event ? (
                <p className="truncate text-xs text-foreground/70">
                  {t(`events.${rule.event}.description`)}
                </p>
              ) : (
                rule.rules && <RuleSummary rules={rule.rules} />
              )}
              {isEventLedRuleShadowed(rule, rules, isEnabled) && (
                <p className="text-xs text-foreground/70">{t("rules.shadowed")}</p>
              )}
            </div>
            <Switch
              checked={isEnabled(rule)}
              disabled={isLocked}
              aria-label={t("rules.enabled", { name: rule.name })}
              onCheckedChange={(checked) => onEnabledChange(rule, checked)}
            />
            <ButtonGroup className="shrink-0">
              <Button
                size="icon"
                variant="outline"
                aria-label={t("rules.edit", { name: rule.name })}
                title={t("rules.edit", { name: rule.name })}
                onClick={() => onEdit(rule)}
              >
                <IconPencil />
              </Button>
              <Button
                size="icon"
                variant="destructive"
                disabled={isLocked}
                aria-label={t("rules.delete", { name: rule.name })}
                title={t("rules.delete", { name: rule.name })}
                onClick={() => onDelete(rule)}
              >
                <IconTrash />
              </Button>
            </ButtonGroup>
          </li>
        ))}
      </ol>
    </SettingsSection>
  );
}
