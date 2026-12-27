import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useDeferredValue, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  EXPORT_RULES_MAX,
  exportedCardsOfPreview,
  exportRulesFormSchema,
  previewMoveRules,
  type ExportRulesFormValues,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Sheet } from "@/components/ui/sheet";
import { Surface } from "@/components/ui/surface";
import { useToast } from "@/components/ui/toast-provider";
import { findCardsMatchingRules } from "@/features/cards/api/scan-photo-zips";
import { useCardBulkActions } from "@/features/cards/api/use-card-bulk-actions";
import { useMoveRuleFields } from "@/features/cards/api/use-move-rule-fields";
import { useMoveRulesSample } from "@/features/cards/api/use-move-rules-sample";
import { useScanPhotoZip } from "@/features/cards/api/use-scan-photo-zip";
import { ExportFormatGroups } from "@/features/cards/components/export-format-groups";
import { MoveRulePreview } from "@/features/cards/components/move-rule-preview";
import { ScanPhotoZipRow } from "@/features/cards/components/scan-photo-zip-row";
import { readExportRulesSelection } from "@/features/cards/lib/export-rules-selection-store";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { RuleGroupEditor } from "@/features/rules/components/rule-group-editor";
import { emptyRules } from "@/features/rules/lib/rules";
import { useLeaveGuard } from "@/features/settings/lib/use-leave-guard";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { MIN_TOUCH_TARGET } from "@/lib/constants/ui";
import { errorMessageWithReason } from "@/lib/error-reason";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { CardSelectionReference } from "@/lib/interfaces/cards";

export default function BulkExportScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const [selection] = useState(readExportRulesSelection);
  const [matchingReferences, setMatchingReferences] = useState<CardSelectionReference[]>([]);
  const [isChoosingFormat, setIsChoosingFormat] = useState(false);
  const collections = useQuery(collectionsQueryOptions(useActiveOrgId()));

  const sourceCollectionGuids = useMemo(
    () => [...new Set(selection?.references.map((reference) => reference.collectionGuid))],
    [selection],
  );
  const sourceCollections = (collections.data ?? []).filter((collection) =>
    sourceCollectionGuids.includes(collection.guid),
  );
  const fieldDefinitions = useMoveRuleFields(sourceCollections[0]?.game ?? null);
  const freeformOptions = sourceCollections.some((collection) => collection.lang !== "en");

  const form = useForm<ExportRulesFormValues>({
    resolver: zodResolver(exportRulesFormSchema),
    defaultValues: { rules: [{ rules: emptyRules() }] },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "rules", keyName: "fieldKey" });
  const { errors, isDirty } = form.formState;
  const { leaveWithoutGuard } = useLeaveGuard({
    isGuarded: isDirty,
    title: t("common.discardTitle"),
    description: t("exportRules.leave"),
    stayLabel: t("common.keepEditing"),
    leaveLabel: t("common.discard"),
  });

  const finish = () => {
    selection?.onFinished();
    leaveWithoutGuard();
  };
  const bulk = useCardBulkActions({
    references: matchingReferences,
    storageLocationGuid: selection?.storageLocationGuid,
    exportName: selection?.exportName ?? "",
    onFinished: finish,
  });
  const photoZip = useScanPhotoZip({ exportName: selection?.exportName ?? "", onStarted: finish });

  const sample = useMoveRulesSample(sourceCollectionGuids);
  const watchedRules = useDeferredValue(useWatch({ control: form.control, name: "rules" }));
  const exportedExamples = useMemo(
    () =>
      exportedCardsOfPreview(previewMoveRules(sample.cards, watchedRules.map((rule) => rule.rules), fieldDefinitions)),
    [sample.cards, watchedRules, fieldDefinitions],
  );

  const findMatching = useMutation({
    mutationFn: ({ rules }: ExportRulesFormValues) =>
      findCardsMatchingRules({
        scanIds: (selection?.references ?? []).map((reference) => reference.scanId),
        rules: rules.map((rule) => rule.rules),
      }),
    onSuccess: (scanIds) => {
      if (scanIds.length === 0) {
        showToast({ message: t("exportRules.none"), tone: "destructive" });
        return;
      }
      const matching = new Set(scanIds);
      setMatchingReferences((selection?.references ?? []).filter((reference) => matching.has(reference.scanId)));
      setIsChoosingFormat(true);
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("exportRules.failed"), error, t), tone: "destructive" }),
  });
  const isExporting = bulk.isPending || photoZip.isStarting;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("exportRules.title")} onBack={() => router.back()} />
      {collections.isError && !collections.data ? (
        <QueryErrorState
          error={collections.error}
          onRetry={() => void collections.refetch()}
          isRetrying={collections.isRefetching}
        />
      ) : collections.isPending ? (
        <PinnedActionsLayout>
          <ListSkeleton rows={3} hasTrailing={false} />
        </PinnedActionsLayout>
      ) : (
        <PinnedActionsLayout
          actions={
            <Button
              label={findMatching.isPending ? t("exportRules.checking") : t("exportRules.export")}
              loading={findMatching.isPending || isExporting}
              disabled={!selection}
              onPress={() => void form.handleSubmit((values) => findMatching.mutate(values))()}
            />
          }
        >
          <AppText size="sm" tone="secondary">
            {t("exportRules.description", { count: selection?.references.length ?? 0 })}
          </AppText>
          {fields.map((ruleField, index) => {
            const number = index + 1;
            const conditionsError = errors.rules?.[index]?.rules?.message;
            return (
              <Surface key={ruleField.fieldKey} style={{ gap: SPACING.md }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.xs }}>
                  <AppText weight="medium" accessibilityRole="header" style={{ flex: 1 }}>
                    {t("moveRules.rule", { number })}
                  </AppText>
                  <IconButton
                    icon="trash"
                    variant="plain"
                    size={MIN_TOUCH_TARGET}
                    accessibilityLabel={t("moveRules.remove", { number })}
                    disabled={fields.length === 1}
                    onPress={() => remove(index)}
                  />
                </View>
                <Controller
                  control={form.control}
                  name={`rules.${index}.rules`}
                  render={({ field }) => (
                    <RuleGroupEditor
                      group={field.value}
                      onChange={field.onChange}
                      fieldDefinitions={fieldDefinitions}
                      freeformOptions={freeformOptions}
                    />
                  )}
                />
                {conditionsError ? (
                  <AppText size="xs" accessibilityRole="alert" style={{ color: colors.destructiveForeground }}>
                    {translateFormErrorMessage(t, String(conditionsError))}
                  </AppText>
                ) : null}
              </Surface>
            );
          })}
          {fields.length < EXPORT_RULES_MAX ? (
            <ListGroup>
              <ListRow icon="plus" title={t("moveRules.add")} onPress={() => append({ rules: emptyRules() })} />
            </ListGroup>
          ) : null}
          <MoveRulePreview
            cards={exportedExamples}
            total={sample.cards.length}
            isLoading={sample.isLoading}
            isError={sample.isError}
            isForExport
          />
        </PinnedActionsLayout>
      )}
      <Sheet
        visible={isChoosingFormat}
        onClose={() => setIsChoosingFormat(false)}
        title={t("cardBulk.selectedCount", { count: matchingReferences.length })}
        contentContainerStyle={{ gap: SPACING.md }}
      >
        <ExportFormatGroups
          key={isChoosingFormat ? "open" : "closed"}
          adapters={bulk.exportAdapters}
          cardCount={matchingReferences.length}
          disabled={isExporting}
          onExport={(run) => {
            setIsChoosingFormat(false);
            bulk.exportCsv(run);
          }}
        />
        {photoZip.isOffered ? (
          <ListGroup>
            <ScanPhotoZipRow
              isPlanLocked={photoZip.isPlanLocked}
              disabled={isExporting}
              onPress={() => {
                setIsChoosingFormat(false);
                photoZip.startZip(matchingReferences.map((reference) => reference.scanId));
              }}
            />
          </ListGroup>
        ) : null}
      </Sheet>
    </View>
  );
}
