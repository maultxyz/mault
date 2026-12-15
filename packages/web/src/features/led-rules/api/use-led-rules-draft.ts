import { useOrg } from "@/features/companies/api/use-organization";
import {
  ledRulesQueryOptions,
  reorderLedRules,
  toLedRuleInput,
  updateLedRule,
} from "@/features/led-rules/api/led-rules";
import { storeLedRulesResult } from "@/features/led-rules/api/rule-caches";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ledRulesDraftFormSchema,
  type LedRule,
  type LedRulesDraftFormValues,
  type Result,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

function toDraft(rules: LedRule[]): LedRulesDraftFormValues {
  return {
    order: rules.map((rule) => rule.guid),
    enabled: Object.fromEntries(rules.map((rule) => [rule.guid, rule.isEnabled])),
  };
}

function orderLedRules(rules: LedRule[], order: string[]): LedRule[] {
  const byGuid = new Map(rules.map((rule) => [rule.guid, rule]));
  const ordered = order.flatMap((guid) => byGuid.get(guid) ?? []);
  const placed = new Set(ordered.map((rule) => rule.guid));
  return [...ordered, ...rules.filter((rule) => !placed.has(rule.guid))];
}

export function useLedRulesDraft(
  gameGuid: string | undefined,
  rules: LedRule[],
  withSounds: boolean,
) {
  const { t } = useTranslation("led-rules");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const rulesOpts = ledRulesQueryOptions(activeOrg?.id, gameGuid, withSounds);
  const values = useMemo(() => toDraft(rules), [rules]);
  const saveFailedKey = withSounds ? "unified.listSaveFailed" : "rules.saveFailed";

  const form = useForm<LedRulesDraftFormValues>({
    resolver: zodResolver(ledRulesDraftFormSchema),
    values,
    resetOptions: { keepDirtyValues: true },
  });
  const order = useWatch({ control: form.control, name: "order" });
  const enabled = useWatch({ control: form.control, name: "enabled" });
  const orderedRules = useMemo(() => orderLedRules(rules, order), [rules, order]);

  const save = async (draft: LedRulesDraftFormValues) => {
    const requests: (() => Promise<Result<LedRule[]>>)[] = rules
      .filter(
        (rule) =>
          draft.enabled[rule.guid] !== undefined &&
          draft.enabled[rule.guid] !== rule.isEnabled,
      )
      .map(
        (rule) => () =>
          updateLedRule(
            rule.guid,
            toLedRuleInput(rule, draft.enabled[rule.guid]),
            gameGuid,
            withSounds,
          ),
      );
    const nextOrder = orderLedRules(rules, draft.order).map((rule) => rule.guid);
    if (nextOrder.some((guid, index) => guid !== rules[index]?.guid)) {
      requests.push(() => reorderLedRules(gameGuid, nextOrder, withSounds));
    }

    let latest: LedRule[] | null = null;
    try {
      for (const request of requests) {
        const result = await request();
        if (!result.success || !result.data) {
          toast.error(result.message || t(saveFailedKey));
          void queryClient.invalidateQueries({ queryKey: rulesOpts.queryKey });
          return;
        }
        latest = result.data;
      }
    } catch {
      toast.error(t(saveFailedKey));
      void queryClient.invalidateQueries({ queryKey: rulesOpts.queryKey });
      return;
    }

    if (latest) {
      storeLedRulesResult(queryClient, activeOrg?.id, rulesOpts.queryKey, latest);
      form.reset(toDraft(latest));
    }
    toast.success(t(withSounds ? "unified.saved" : "rules.saved"));
  };

  return {
    orderedRules,
    isEnabled: (rule: LedRule) => enabled[rule.guid] ?? rule.isEnabled,
    setEnabled: (rule: LedRule, isEnabled: boolean) =>
      form.setValue(`enabled.${rule.guid}`, isEnabled, { shouldDirty: true }),
    move: (rule: LedRule, offset: number) => {
      const sameTrigger = orderedRules.filter((other) => other.trigger === rule.trigger);
      const target = sameTrigger[sameTrigger.indexOf(rule) + offset];
      if (!target) return;
      const next = orderedRules.map((other) => other.guid);
      const from = next.indexOf(rule.guid);
      const to = next.indexOf(target.guid);
      next[from] = target.guid;
      next[to] = rule.guid;
      form.setValue("order", next, { shouldDirty: true });
    },
    isDirty: form.formState.isDirty,
    isSaving: form.formState.isSubmitting,
    save: () => void form.handleSubmit(save)(),
    discard: () => form.reset(values, DISCARD_RESET_OPTIONS),
  };
}
