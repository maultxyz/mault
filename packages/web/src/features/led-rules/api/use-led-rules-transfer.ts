import { useCollections } from "@/features/collections/api/use-collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { addLedRule, ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { storeLedRulesResult } from "@/features/led-rules/api/rule-caches";
import { copyWithToast } from "@/lib/clipboard";
import { downloadBlob } from "@/lib/download";
import { toast } from "@/lib/toast";
import {
  buildLedRulesExport,
  ledRulesExportFilename,
  parseLedRulesExport,
  planLedRulesImport,
  serializeLedRulesExport,
  type LedRule,
  type LedRulesExport,
} from "@magic-vault/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function useLedRulesTransfer(
  rules: LedRule[],
  gameGuid: string | undefined,
  withSounds: boolean,
) {
  const { t } = useTranslation("led-rules");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const { activeCollection } = useCollections();
  const gameKey = activeCollection?.game?.key ?? null;
  const [isImporting, setIsImporting] = useState(false);
  const exported = buildLedRulesExport(rules, gameGuid ? gameKey : null);

  const copy = () =>
    copyWithToast(
      serializeLedRulesExport(exported),
      t("transfer.toasts.copied"),
      t("transfer.toasts.copyFailed"),
    );

  const download = () =>
    downloadBlob(
      new Blob([serializeLedRulesExport(exported)], { type: "application/json" }),
      ledRulesExportFilename(exported),
    );

  const importText = async (text: string) => {
    let parsed: LedRulesExport;
    try {
      parsed = parseLedRulesExport(text);
    } catch {
      toast.error(t("transfer.toasts.invalid"));
      return;
    }
    const plan = planLedRulesImport(parsed, gameKey, gameGuid ?? null);
    const skipped =
      plan.skippedCardRuleCount > 0
        ? t("transfer.toasts.cardRulesSkipped", { count: plan.skippedCardRuleCount })
        : undefined;
    if (plan.inputs.length === 0) {
      toast.error(t("transfer.toasts.nothingToImport"), { description: skipped });
      return;
    }

    const rulesQueryKey = ledRulesQueryOptions(activeOrg?.id, gameGuid, withSounds).queryKey;
    let importedCount = 0;
    let latest: LedRule[] | null = null;
    let failure: string | undefined;
    setIsImporting(true);
    try {
      for (const input of plan.inputs) {
        const result = await addLedRule(input, gameGuid, withSounds);
        if (!result.success || !result.data) {
          failure = result.message || t("transfer.toasts.importFailed");
          break;
        }
        latest = result.data;
        importedCount++;
      }
    } catch {
      failure = t("transfer.toasts.importFailed");
    } finally {
      if (latest) storeLedRulesResult(queryClient, activeOrg?.id, rulesQueryKey, latest);
      setIsImporting(false);
    }

    if (!failure) {
      toast.success(t("transfer.toasts.imported", { count: importedCount }), { description: skipped });
    } else if (importedCount > 0) {
      toast.error(
        t("transfer.toasts.importedSome", { imported: importedCount, total: plan.inputs.length }),
        { description: failure },
      );
    } else {
      toast.error(failure);
    }
  };

  return {
    canExport: exported.rules.length > 0,
    isImporting,
    copy: () => void copy(),
    download,
    importFile: (file: File) => void file.text().then(importText),
  };
}
