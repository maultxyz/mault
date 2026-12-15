import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ledRulesDraftFormSchema, type LedRule, type LedRulesDraftFormValues } from "@magic-vault/shared";
import {
  deleteLedRule,
  ledRuleInputOf,
  ledRulesQueryOptions,
  reorderLedRules,
  updateLedRule,
} from "@/features/led-rules/api/led-rules";
import { useLedRulesEnabled, useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-led-rules-enabled";
import { moveLedRuleWithinTrigger, orderLedRules, toLedRulesDraft } from "@/features/led-rules/lib/led-rules-draft";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useRulesData } from "@/features/rules/api/use-rules-data";
import { soundClipsQueryOptions, soundRuleCountQueryOptions } from "@/features/sounds/api/sounds";
import { useActiveOrg } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import type { SettingsMessage } from "@/lib/interfaces/settings";

export function useLedRulesSettings() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const orgId = org?.id ?? null;
  const isEnabled = useLedRulesEnabled();
  const withSounds = useSoundAndLightRulesEnabled();
  const { collection, gameGuid, fieldDefinitions } = useRulesData();
  const rulesOptions = ledRulesQueryOptions(orgId, gameGuid, isEnabled, withSounds);
  const rulesQuery = useQuery(rulesOptions);
  const rules = useMemo(() => rulesQuery.data ?? [], [rulesQuery.data]);
  const billing = useQuery(billingQueryOptions(orgId)).data;
  const clips = useQuery({ ...soundClipsQueryOptions(orgId), enabled: !!orgId && withSounds }).data ?? [];
  const soundRuleCount = useQuery({ ...soundRuleCountQueryOptions(orgId), enabled: !!orgId && withSounds }).data ?? 0;
  const ruleLimit = billing?.maxLedRules ?? null;
  const atLightRuleLimit = ruleLimit !== null && (billing?.ledRuleCount ?? 0) >= ruleLimit;
  const soundRuleLimit = withSounds ? (billing?.maxSoundRules ?? null) : null;
  const atSoundRuleLimit = soundRuleLimit !== null && soundRuleCount >= soundRuleLimit;
  const atRuleLimit = withSounds ? atLightRuleLimit && atSoundRuleLimit : atLightRuleLimit;
  const copyKey = withSounds ? "settings.ledRules.unified" : "settings.ledRules";
  const isLoadError = isEnabled && rulesQuery.isError && !rulesQuery.data;
  const [message, setMessage] = useState<SettingsMessage | null>(null);
  const [saveError, setSaveError] = useState(false);

  const values = useMemo(() => toLedRulesDraft(rules), [rules]);
  const form = useForm<LedRulesDraftFormValues>({
    resolver: zodResolver(ledRulesDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const order = useWatch({ control: form.control, name: "order" });
  const enabled = useWatch({ control: form.control, name: "enabled" });
  const orderedRules = useMemo(() => orderLedRules(rules, order ?? []), [rules, order]);

  const storeRules = (latest: LedRule[]) => {
    void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId], refetchType: "none" });
    void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
    void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
    queryClient.setQueryData(rulesOptions.queryKey, latest);
  };

  const removeRule = useMutation({
    mutationFn: (guid: string) => deleteLedRule(guid, gameGuid, withSounds),
    onSuccess: storeRules,
    onError: () => setMessage({ tone: "destructive", text: t(`${copyKey}.saveFailed`) }),
  });

  const submit = async (draft: LedRulesDraftFormValues) => {
    setSaveError(false);
    try {
      let latest: LedRule[] | null = null;
      for (const rule of rules) {
        const next = draft.enabled[rule.guid];
        if (next === undefined || next === rule.isEnabled) continue;
        latest = await updateLedRule(rule.guid, ledRuleInputOf(rule, next), gameGuid, withSounds);
      }
      const nextOrder = orderLedRules(rules, draft.order).map((rule) => rule.guid);
      if (nextOrder.some((guid, index) => guid !== rules[index]?.guid)) {
        latest = await reorderLedRules(gameGuid, nextOrder, withSounds);
      }
      if (latest) {
        storeRules(latest);
        form.reset(toLedRulesDraft(latest));
      } else {
        form.reset(draft);
      }
      setMessage({ tone: "success", text: t(withSounds ? "settings.ledRules.unified.saved" : "settings.ledRules.saved") });
    } catch {
      setSaveError(true);
      void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId] });
    }
  };

  return {
    isEnabled,
    withSounds,
    clips,
    fieldDefinitions,
    collection,
    gameGuid,
    rulesQuery,
    orderedRules,
    ruleLimit,
    atRuleLimit,
    atLightRuleLimit,
    soundRuleLimit,
    atSoundRuleLimit,
    isLoadError,
    message,
    saveError,
    isDirty: isEnabled && !isLoadError && form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    isRuleEnabled: (rule: LedRule) => enabled?.[rule.guid] ?? rule.isEnabled,
    setRuleEnabled: (rule: LedRule, value: boolean) =>
      form.setValue(`enabled.${rule.guid}`, value, { shouldDirty: true }),
    move: (rule: LedRule, offset: number) =>
      form.setValue("order", moveLedRuleWithinTrigger(orderedRules, rule.guid, offset), { shouldDirty: true }),
    removeRule: (guid: string) => removeRule.mutate(guid),
    save: () => form.handleSubmit(submit)(),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
