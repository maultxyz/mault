import { zodResolver } from "@hookform/resolvers/zod";
import {
  collectionCsvFormatLabel,
  deckLinkImportRequestSchema,
  parseCollectionCsv,
  type DeckLinkImportFailure,
  type DeckLinkImportRequest,
  fixCollectionCsvRow,
  type CollectionCsvUnmatchedRow,
  type PlayingCard,
} from "@magic-vault/shared";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCollectionCsvParseOptions } from "@/hooks/use-condition-grades";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Sheet } from "@/components/ui/sheet";
import { CardCorrectionSearch } from "@/features/cards/components/card-correction-search";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO } from "@/lib/constants/scanner";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast-provider";
import { TextField } from "@/components/ui/text-field";
import { importCollectionCsv, loadDeckLink, previewCollectionCsvImport } from "@/features/collections/api/collections";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { useTheme } from "@/hooks/use-theme";
import { COLLECTION_CSV_IMPORT_MIME_TYPES } from "@/lib/constants/collections";
import { FONT_SIZE, SPACING } from "@/lib/constants/theme";
import type { CollectionCsvImportFile } from "@/lib/interfaces/collections";

export default function CollectionCsvImportScreen() {
  const { guid } = useLocalSearchParams<{ guid: string }>();
  const { t } = useTranslation();
  const csvParseOptions = useCollectionCsvParseOptions();
  const colors = useTheme();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [file, setFile] = useState<CollectionCsvImportFile | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const preview = useMutation({
    mutationFn: (parsed: CollectionCsvImportFile["parsed"]) => previewCollectionCsvImport(guid, { rows: parsed.rows }),
  });
  const importRows = useMutation({
    mutationFn: (parsed: CollectionCsvImportFile["parsed"]) => importCollectionCsv(guid, { rows: parsed.rows }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["collection-cards", guid] });
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      router.back();
      if (result.queuedJob) return;
      showToast({ message: t("collections.importCsv.imported", { count: result.importedCopies }), tone: "success" });
    },
  });
  const previewResult = preview.data;
  const hasScanTools = useMobileScanToolsEnabled();
  const [fixingRow, setFixingRow] = useState<CollectionCsvUnmatchedRow | null>(null);
  const canFixRows = hasScanTools && !preview.isPending && !importRows.isPending;
  const fixRow = (card: PlayingCard) => {
    if (!file || !fixingRow) return;
    const parsed = { ...file.parsed, rows: fixCollectionCsvRow(file.parsed.rows, fixingRow.lineNumber, card) };
    setFile({ ...file, parsed });
    setFixingRow(null);
    preview.mutate(parsed);
  };
  const deckLinkForm = useForm<DeckLinkImportRequest>({
    resolver: zodResolver(deckLinkImportRequestSchema),
    defaultValues: { url: "" },
  });
  const deckLink = useMutation({
    mutationFn: async ({ url }: DeckLinkImportRequest): Promise<DeckLinkImportFailure | null> => {
      const result = await loadDeckLink(url.trim()).catch(() => null);
      if (!result) return "unavailable";
      if (!result.success || !result.data) return result.failure ?? "unavailable";
      const deck = result.data;
      const parsed = { format: deck.source, rows: deck.rows, skippedRows: 0, hasNameColumn: true };
      setReadFailed(false);
      preview.reset();
      importRows.reset();
      setFile({ fileName: deck.deckName || (collectionCsvFormatLabel(deck.source) ?? ""), parsed });
      preview.mutate(parsed);
      return null;
    },
  });

  const pickFile = async () => {
    setReadFailed(false);
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: COLLECTION_CSV_IMPORT_MIME_TYPES, copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return;
      const parsed = parseCollectionCsv(await new File(asset.uri).text(), csvParseOptions);
      preview.reset();
      importRows.reset();
      setFile({ fileName: asset.name, parsed });
      if (parsed.hasNameColumn && parsed.rows.length > 0) preview.mutate(parsed);
    } catch {
      setReadFailed(true);
    }
  };

  const formatLabel = file ? (collectionCsvFormatLabel(file.parsed.format) ?? t("collections.importCsv.genericFormat")) : "";

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("collections.importCsv.title")} subtitle={t("collections.importCsv.description")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("collections.importCsv.import", { count: previewResult?.matchedCopies ?? 0 })}
            loading={importRows.isPending}
            disabled={!file || !previewResult || previewResult.matchedCopies === 0 || preview.isPending}
            onPress={() => file && importRows.mutate(file.parsed)}
          />
        }
      >
        <Controller
          control={deckLinkForm.control}
          name="url"
          render={({ field, fieldState }) => (
            <TextField
              label={t("collections.importCsv.deckLink.label")}
              placeholder={t("collections.importCsv.deckLink.placeholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={deckLinkForm.handleSubmit((values) => deckLink.mutate(values))}
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <Button
          variant="secondary"
          label={t("collections.importCsv.deckLink.load")}
          loading={deckLink.isPending}
          disabled={importRows.isPending}
          onPress={deckLinkForm.handleSubmit((values) => deckLink.mutate(values))}
        />
        {deckLink.data ? (
          <Callout tone="destructive" title={t(`collections.importCsv.deckLink.failure.${deckLink.data}`)} />
        ) : null}
        <Button
          variant="secondary"
          icon="upload"
          label={file ? t("collections.importCsv.chooseAnother") : t("collections.importCsv.chooseFile")}
          onPress={() => void pickFile()}
        />
        {readFailed ? <Callout tone="destructive" title={t("collections.importCsv.readFailed")} /> : null}
        {importRows.isError ? (
          <Callout tone="destructive" title={importRows.error.message || t("collections.importCsv.failed")} />
        ) : null}
        {file ? (
          <View style={{ gap: SPACING.md }}>
            <AppText tone="secondary" numberOfLines={1}>
              {file.fileName}
            </AppText>
            {!file.parsed.hasNameColumn ? (
              <Callout tone="destructive" title={t("collections.importCsv.noNameColumn")} />
            ) : file.parsed.rows.length === 0 ? (
              <Callout tone="destructive" title={t("collections.importCsv.emptyFile")} />
            ) : (
              <>
                <AppText tone="secondary" accessibilityLiveRegion="polite">
                  {[
                    t("collections.importCsv.detectedFormat", { format: formatLabel }),
                    file.parsed.skippedRows > 0 ? t("collections.importCsv.skipped", { count: file.parsed.skippedRows }) : null,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </AppText>
                {(file.parsed.unrecognizedLanguages?.length ?? 0) > 0 ? (
                  <Callout
                    tone="warning"
                    title={t("collections.importCsv.unrecognizedLanguages", {
                      values: file.parsed.unrecognizedLanguages?.join(", "),
                    })}
                  />
                ) : null}
                {preview.isPending ? (
                  <View style={{ height: Math.round(FONT_SIZE.base * 1.45), justifyContent: "center" }}>
                    <Skeleton width="45%" height={FONT_SIZE.base} />
                  </View>
                ) : null}
                {preview.isError ? (
                  <Callout tone="destructive" title={preview.error.message || t("collections.importCsv.previewFailed")} />
                ) : null}
                {previewResult ? (
                  <>
                    <AppText size="base" weight="semibold" accessibilityLiveRegion="polite">
                      {t("collections.importCsv.matched", { count: previewResult.matchedCopies })}
                    </AppText>
                    {previewResult.unmatchedRowCount > 0 ? (
                      <>
                        <Callout
                          tone="warning"
                          title={t("collections.importCsv.unmatchedTitle", { count: previewResult.unmatchedRowCount })}
                          description={hasScanTools ? t("collections.importCsv.fixHint") : undefined}
                        />
                        <ListGroup>
                          {previewResult.unmatchedRows.map((row) => (
                            <ListRow
                              key={row.lineNumber}
                              onPress={canFixRows ? () => setFixingRow(row) : undefined}
                              title={row.name}
                              subtitle={t("collections.importCsv.unmatchedLine", {
                                line: row.lineNumber,
                                quantity: row.quantity,
                                name: [row.setCode, row.collectorNumber].filter(Boolean).join(" ") || row.name,
                              })}
                            />
                          ))}
                        </ListGroup>
                      </>
                    ) : null}
                  </>
                ) : null}
              </>
            )}
          </View>
        ) : null}
      </PinnedActionsLayout>
      <Sheet
        visible={!!fixingRow}
        onClose={() => setFixingRow(null)}
        title={t("collections.importCsv.fixTitle")}
        description={fixingRow?.name}
        maxHeightRatio={BATCH_SCAN_CORRECTION_SHEET_MAX_HEIGHT_RATIO}
      >
        {fixingRow ? (
          <CardCorrectionSearch
            key={fixingRow.lineNumber}
            scope={{ collectionGuid: guid }}
            initialQuery={fixingRow.name}
            onSelect={fixRow}
          />
        ) : null}
      </Sheet>
    </View>
  );
}
