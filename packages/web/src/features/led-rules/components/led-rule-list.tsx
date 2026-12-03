import { DeleteDialog } from "@/components/delete-dialog";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useOrg } from "@/features/companies/api/use-organization";
import { deleteLedRule, ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { useLedRulesDraft } from "@/features/led-rules/api/use-led-rules-draft";
import { LedRuleDialog } from "@/features/led-rules/components/led-rule-dialog";
import { LedRuleSection } from "@/features/led-rules/components/led-rule-section";
import type { LedRuleListProps } from "@/lib/interfaces/led-rules";
import { toast } from "@/lib/toast";
import { billingQueryOptions } from "@/features/billing/api/billing";
import { PlanNotice } from "@/components/plan-notice";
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
  const rulesOpts = ledRulesQueryOptions(activeOrg?.id, gameGuid);
  const { data: rules = [], isLoading, isError, refetch } = useQuery(rulesOpts);
  const [dialogTrigger, setDialogTrigger] = useState<LedRuleTrigger | null>(null);
  const [editing, setEditing] = useState<LedRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LedRule | null>(null);

  const remove = useMutation({
    mutationFn: (guid: string): Promise<Result<LedRule[]>> => deleteLedRule(guid),
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("rules.saveFailed"));
        return;
      }
      queryClient.setQueryData(rulesOpts.queryKey, result.data);
      void queryClient.invalidateQueries({
        queryKey: billingQueryOptions(activeOrg?.id).queryKey,
      });
    },
    onError: () => toast.error(t("rules.saveFailed")),
  });

  const draft = useLedRulesDraft(gameGuid, rules);
  const isLocked = remove.isPending || draft.isSaving;
  const { data: billing } = useQuery(billingQueryOptions(activeOrg?.id));
  const ruleLimit = billing?.maxLedRules ?? null;
  const atRuleLimit = ruleLimit !== null && (billing?.ledRuleCount ?? 0) >= ruleLimit;
  const canAdd = !isLoading && !isError && !atRuleLimit;

  const openDialog = (trigger: LedRuleTrigger, rule: LedRule | null) => {
    setEditing(rule);
    setDialogTrigger(trigger);
  };

  const sectionProps = {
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
      {atRuleLimit && (
        <PlanNotice
          message={t("rules.limitReached", { count: ruleLimit })}
          linkLabel={t("rules.upgrade")}
        />
      )}
      {isError && (
        <LoadErrorCallout message={t("rules.loadFailed")} onRetry={() => void refetch()} />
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
      </SettingsSections>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("rules.deleteConfirmTitle")}
        description={t("rules.deleteConfirmDescription", { name: deleteTarget?.name })}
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
