import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import {
  buildLedRulesExport,
  ledRulesExportFilename,
  parseLedRulesExport,
  planLedRulesImport,
  serializeLedRulesExport,
  type LedRule,
  type LedRulesExport,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { addLedRule, ledRulesQueryOptions } from "@/features/led-rules/api/led-rules";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { BIN_RULES_FILE_MIME_TYPES } from "@/lib/constants/rules";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { LedRulesImportOutcome } from "@/lib/interfaces/led-rules";

export function useLedRulesTransfer(
  rules: LedRule[],
  gameGuid: string | undefined,
  gameKey: string | null,
  withSounds: boolean,
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { showToast } = useToast();
  const exported = buildLedRulesExport(rules, gameGuid ? gameKey : null);

  const copy = useMutation({
    mutationFn: () => Clipboard.setStringAsync(serializeLedRulesExport(exported)),
    onSuccess: () => showToast({ message: t("settings.ledRules.transfer.toasts.copied"), tone: "success" }),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.ledRules.transfer.toasts.copyFailed"), error, t), tone: "destructive" }),
  });

  const share = useMutation({
    mutationFn: async () => {
      const file = new File(Paths.cache, ledRulesExportFilename(exported));
      if (file.exists) file.delete();
      file.create();
      file.write(serializeLedRulesExport(exported));
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: file.name });
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.ledRules.transfer.toasts.exportFailed"), error, t), tone: "destructive" }),
  });

  const importFile = useMutation({
    mutationFn: async (): Promise<LedRulesImportOutcome> => {
      const picked = await DocumentPicker.getDocumentAsync({ type: BIN_RULES_FILE_MIME_TYPES, copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return { status: "cancelled" };
      let parsed: LedRulesExport;
      try {
        parsed = parseLedRulesExport(await new File(asset.uri).text());
      } catch {
        return { status: "invalid" };
      }
      const plan = planLedRulesImport(parsed, gameKey, gameGuid ?? null);
      if (plan.inputs.length === 0) return { status: "nothingToImport", skippedCardRuleCount: plan.skippedCardRuleCount };
      let importedCount = 0;
      let failure: unknown = null;
      for (const input of plan.inputs) {
        try {
          const latest = await addLedRule(input, gameGuid, withSounds);
          queryClient.setQueryData(ledRulesQueryOptions(orgId, gameGuid, true, withSounds).queryKey, latest);
          importedCount++;
        } catch (error) {
          failure = error;
          break;
        }
      }
      if (importedCount > 0) {
        void queryClient.invalidateQueries({ queryKey: ["led-rules", orgId], refetchType: "none" });
        void queryClient.invalidateQueries({ queryKey: ["sound-rules", orgId] });
        void queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
      }
      if (failure !== null && importedCount === 0) throw failure;
      return {
        status: "imported",
        importedCount,
        totalCount: plan.inputs.length,
        skippedCardRuleCount: plan.skippedCardRuleCount,
        failure,
      };
    },
    onSuccess: (outcome) => {
      if (outcome.status === "cancelled") return;
      if (outcome.status === "invalid") {
        showToast({ message: t("settings.ledRules.transfer.toasts.invalid"), tone: "destructive" });
        return;
      }
      const skipped =
        outcome.skippedCardRuleCount > 0
          ? t("settings.ledRules.transfer.toasts.cardRulesSkipped", { count: outcome.skippedCardRuleCount })
          : null;
      if (outcome.status === "nothingToImport") {
        showToast({
          message: [t("settings.ledRules.transfer.toasts.nothingToImport"), skipped].filter(Boolean).join(". "),
          tone: "destructive",
        });
        return;
      }
      if (outcome.failure !== null) {
        showToast({
          message: errorMessageWithReason(
            t("settings.ledRules.transfer.toasts.importedSome", { imported: outcome.importedCount, total: outcome.totalCount }),
            outcome.failure,
            t,
          ),
          tone: "destructive",
        });
        return;
      }
      showToast({
        message: [t("settings.ledRules.transfer.toasts.imported", { count: outcome.importedCount }), skipped]
          .filter(Boolean)
          .join(". "),
        tone: "success",
      });
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.ledRules.transfer.toasts.importFailed"), error, t), tone: "destructive" }),
  });

  return {
    canExport: exported.rules.length > 0,
    isImporting: importFile.isPending,
    copy: () => copy.mutate(),
    share: () => share.mutate(),
    importFile: () => importFile.mutate(),
  };
}
