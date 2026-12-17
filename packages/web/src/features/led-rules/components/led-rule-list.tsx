import { DeleteDialog } from "@/components/delete-dialog";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { PlanNotice } from "@/components/plan-notice";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { deleteLedRule, ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { storeLedRulesResult } from "@/features/led-rules/api/rule-caches";
import { useLedRulesDraft } from "@/features/led-rules/api/use-led-rules-draft";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-sound-and-light-rules-enabled";
import { LedRuleDialog } from "@/features/led-rules/components/led-rule-dialog";
import { LedRuleSection } from "@/features/led-rules/components/led-rule-section";
import { LedRulesTransferSection } from "@/features/led-rules/components/led-rules-transfer-section";
import {
  soundClipsQueryOptions,
  soundRuleCountQueryOptions,
} from "@/features/sounds/api/sounds";
import type { LedRuleListProps } from "@/lib/interfaces/led-rules";
import { toast } from "@/lib/toast";
import {
  type LedRule,
  type LedRuleTrigger,
  type Result,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function LedRuleList({ gameGuid }: LedRuleListProps) {
  const { t } = useTranslation("led-rules");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const withSounds = useSoundAndLightRulesEnabled();
  const canTransferRules = useFeatureFlag("ledRulesTransfer");
  const rulesOpts = ledRulesQueryOptions(activeOrg?.id, gameGuid, withSounds);
  const { data: rules = [], isLoading, isError, refetch } = useQuery(rulesOpts);
  const { data: clips = [] } = useQuery({
    ...soundClipsQueryOptions(activeOrg?.id),
    enabled: !!activeOrg?.id && withSounds,
  });
  const { data: soundRuleCount = 0 } = useQuery({
    ...soundRuleCountQueryOptions(activeOrg?.id),
    enabled: !!activeOrg?.id && withSounds,
  });
  const [dialogTrigger, setDialogTrigger] = useState<LedRuleTrigger | null>(null);
  const [editing, setEditing] = useState<LedRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LedRule | null>(null);
  const copyKey = withSounds ? "unified" : "rules";

  const remove = useMutation({
    mutationFn: (guid: string): Promise<Result<LedRule[]>> =>
      deleteLedRule(guid, gameGuid, withSounds),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t(withSounds ? "unified.listSaveFailed" : "rules.saveFailed"));
        return;
      }
      storeLedRulesResult(queryClient, activeOrg?.id, rulesOpts.queryKey, result.data);
    },
    onError: () => toast.error(t(withSounds ? "unified.listSaveFailed" : "rules.saveFailed")),
  });

  const draft = useLedRulesDraft(gameGuid, rules, withSounds);
  const isLocked = remove.isPending || draft.isSaving;
  const { data: billing } = useQuery(billingQueryOptions(activeOrg?.id));
  const lightRuleLimit = billing?.maxLedRules ?? null;
  const atLightRuleLimit =
    lightRuleLimit !== null && (billing?.ledRuleCount ?? 0) >= lightRuleLimit;
  const soundRuleLimit = withSounds ? (billing?.maxSoundRules ?? null) : null;
  const atSoundRuleLimit = soundRuleLimit !== null && soundRuleCount >= soundRuleLimit;
  const atRuleLimit = withSounds ? atLightRuleLimit && atSoundRuleLimit : atLightRuleLimit;
  const canAdd = !isLoading && !isError && !atRuleLimit;

  const openDialog = (trigger: LedRuleTrigger, rule: LedRule | null) => {
    setEditing(rule);
    setDialogTrigger(trigger);
  };

  const sectionProps = {
    withSounds,
    clips,
    isLoading,
    isLocked,
    isEnabled: draft.isEnabled,
    onEnabledChange: draft.setEnabled,
    onMove: draft.move,
    onEdit: (rule: LedRule) => openDialog(rule.trigger, rule),
    onDelete: setDeleteTarget,
  };

  return (
    <>
      {atLightRuleLimit && (
        <PlanNotice
          message={t("rules.limitReached", { count: lightRuleLimit })}
          linkLabel={t("rules.upgrade")}
        />
      )}
      {atSoundRuleLimit && (
        <PlanNotice
          message={t("unified.soundLimitReached", { count: soundRuleLimit })}
          linkLabel={t("rules.upgrade")}
        />
      )}
      {isError && (
        <LoadErrorCallout
          message={t(withSounds ? "unified.loadFailed" : "rules.loadFailed")}
          onRetry={() => void refetch()}
        />
      )}
      <SettingsSections>
        <LedRuleSection
          {...sectionProps}
          trigger="event"
          rules={draft.orderedRules.filter((rule) => rule.trigger === "event")}
          canAdd={canAdd}
          onAdd={() => openDialog("event", null)}
        />
        {gameGuid && (
          <LedRuleSection
            {...sectionProps}
            trigger="card"
            rules={draft.orderedRules.filter((rule) => rule.trigger === "card")}
            canAdd={canAdd}
            onAdd={() => openDialog("card", null)}
          />
        )}
        {canTransferRules && (
          <LedRulesTransferSection
            rules={rules}
            gameGuid={gameGuid}
            withSounds={withSounds}
            canImport={!isLoading && !isError && !atLightRuleLimit && !isLocked}
          />
        )}
      </SettingsSections>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t(`${copyKey}.deleteConfirmTitle`)}
        description={t(`${copyKey}.deleteConfirmDescription`, { name: deleteTarget?.name })}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.guid);
        }}
      />
      <LedRuleDialog
        open={dialogTrigger !== null}
        onOpenChange={(open) => {
          if (!open) setDialogTrigger(null);
        }}
        rule={editing}
        trigger={dialogTrigger ?? "event"}
        gameGuid={gameGuid}
        withSounds={withSounds}
        clips={clips}
      />
      <SaveBar
        show={draft.isDirty}
        isSaving={draft.isSaving}
        onSave={draft.save}
        onDiscard={draft.discard}
      />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </>
  );
}
