import { CardListFileButton } from "@/components/card-list-file-button";
import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollectionCsvImport } from "@/features/cards/api/use-collection-csv-import";
import type {
  CollectionCsvImportDialogProps,
  CollectionCsvImportFile,
} from "@/lib/interfaces/cards";
import { DeckImportPreviewTable } from "@/features/cards/components/deck-import-preview-table";
import { DeckLinkImportForm } from "@/features/cards/components/deck-link-import-form";
import {
  collectionCsvFormatLabel,
  DECK_LINK_SOURCE_LABELS,
  parseCollectionCsv,
  type DeckLinkImport,
  type PlayingCard,
} from "@magic-vault/shared";
import { CardSearchPicker } from "@/features/cards/components/card-search-picker";
import { IconAlertTriangle, IconFileSpreadsheet } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function CollectionCsvImportDialog({
  open,
  onOpenChange,
  collectionGuid,
  initialDeckLink,
}: CollectionCsvImportDialogProps) {
  const { t } = useTranslation("cards");
  const { preview, importRows } = useCollectionCsvImport(collectionGuid);
  const [file, setFile] = useState<CollectionCsvImportFile | null>(null);
  const [fixingLineNumber, setFixingLineNumber] = useState<number | null>(null);
  const fixingRow =
    fixingLineNumber == null
      ? null
      : (file?.parsed.rows.find((row) => row.lineNumber === fixingLineNumber) ??
        null);
  const rows = file?.parsed.rows ?? [];
  const previewResult = preview.data;
  const canImport =
    !!previewResult &&
    previewResult.matchedCopies > 0 &&
    !preview.isPending &&
    !importRows.isPending;

  const reset = () => {
    setFile(null);
    setFixingLineNumber(null);
    preview.reset();
    importRows.reset();
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) reset();
    onOpenChange(isOpen);
  };

  const handleFileRead = ({ text, fileName }: { text: string; fileName: string }) => {
    const parsed = parseCollectionCsv(text);
    preview.reset();
    setFile({ fileName, parsed });
    if (parsed.hasNameColumn && parsed.rows.length > 0) preview.mutate({ rows: parsed.rows });
  };

  const handleDeckLoaded = (deck: DeckLinkImport) => {
    preview.reset();
    setFile({
      fileName: deck.deckName || DECK_LINK_SOURCE_LABELS[deck.source],
      deckLinkSource: deck.source,
      parsed: {
        format: deck.source,
        rows: deck.rows,
        skippedRows: 0,
        hasNameColumn: true,
      },
    });
    preview.mutate({ rows: deck.rows, includeMatchedRows: true });
  };

  const pickCardForRow = (lineNumber: number, card: PlayingCard) => {
    if (!file) return;
    const fixedRows = file.parsed.rows.map((row) =>
      row.lineNumber === lineNumber
        ? {
            ...row,
            name: card.name,
            catalogId: card.id,
            setCode: card.set ?? null,
            setName: card.setName ?? null,
            collectorNumber: card.collectorNumber ?? null,
          }
        : row,
    );
    setFile({ ...file, parsed: { ...file.parsed, rows: fixedRows } });
    setFixingLineNumber(null);
    preview.mutate({
      rows: fixedRows,
      includeMatchedRows: !!file.deckLinkSource,
    });
  };

  const handleImport = async () => {
    const imported = await importRows.mutateAsync(rows).catch(() => null);
    if (imported) handleOpenChange(false);
  };

  return (
    <DynamicDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t("importCsv.title")}
      description={t("importCsv.description")}
      className={cn(
        "data-[vaul-drawer-direction=bottom]:max-h-[90dvh]",
        file?.deckLinkSource ? "sm:max-w-2xl" : "sm:max-w-lg",
      )}
      footer={
        <Button
          type="button"
          className="w-full"
          disabled={!canImport}
          onClick={() => void handleImport()}
        >
          {t("importCsv.import", { count: previewResult?.matchedCopies ?? 0 })}
        </Button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <DeckLinkImportForm
          initialDeckLink={initialDeckLink}
          disabled={importRows.isPending}
          onDeckLoaded={handleDeckLoaded}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <CardListFileButton onFileRead={handleFileRead} />
          {file && (
            <span className="flex min-w-0 items-center gap-1.5 text-control text-foreground/70">
              <IconFileSpreadsheet className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{file.fileName}</span>
            </span>
          )}
        </div>

        {file && (
          <div role="status" className="flex flex-col gap-3">
            {!file.parsed.hasNameColumn ? (
              <Callout variant="error" icon={IconAlertTriangle}>
                {t("importCsv.noNameColumn")}
              </Callout>
            ) : file.parsed.rows.length === 0 ? (
              <Callout variant="error" icon={IconAlertTriangle}>
                {t("importCsv.emptyFile")}
              </Callout>
            ) : (
              <>
                <p className="text-control text-foreground/70">
                  {file.deckLinkSource
                    ? t("importCsv.deckLink.loaded", {
                        source: DECK_LINK_SOURCE_LABELS[file.deckLinkSource],
                      })
                    : t("importCsv.detectedFormat", {
                        format:
                          collectionCsvFormatLabel(file.parsed.format) ??
                          t("importCsv.genericFormat"),
                      })}
                  {file.parsed.skippedRows > 0 &&
                    ` ${t("importCsv.skipped", { count: file.parsed.skippedRows })}`}
                </p>
                {(file.parsed.unrecognizedLanguages?.length ?? 0) > 0 && (
                  <Callout variant="warning">
                    {t("importCsv.unrecognizedLanguages", {
                      values: file.parsed.unrecognizedLanguages?.join(", "),
                    })}
                  </Callout>
                )}
                {preview.isPending && (
                  <>
                    <span className="sr-only">{t("importCsv.checking")}</span>
                    <Skeleton className="h-3.5 w-40 rounded-sm" />
                    <Skeleton className="h-16 w-full rounded-lg" />
                  </>
                )}
                {preview.isError && (
                  <Callout variant="error" icon={IconAlertTriangle}>
                    {preview.error instanceof Error
                      ? preview.error.message
                      : t("importCsv.previewFailed")}
                  </Callout>
                )}
                {previewResult && (
                  <>
                    <p className="text-sm font-medium">
                      {t("importCsv.matched", { count: previewResult.matchedCopies })}
                    </p>
                    {file.deckLinkSource && previewResult.matchedRows && (
                      <DeckImportPreviewTable
                        rows={rows}
                        matchedRows={previewResult.matchedRows}
                      />
                    )}
                    {!file.deckLinkSource && previewResult.unmatchedRowCount > 0 && (
                      <Callout
                        variant="warning"
                        icon={IconAlertTriangle}
                        title={t("importCsv.unmatchedTitle", {
                          count: previewResult.unmatchedRowCount,
                        })}
                      >
                        <ul className="mt-1 flex max-h-48 flex-col gap-0.5 overflow-y-auto">
                          {previewResult.unmatchedRows.map((row) => (
                            <li
                              key={row.lineNumber}
                              className="flex items-center justify-between gap-2"
                            >
                              <span className="min-w-0">
                                {t("importCsv.unmatchedLine", {
                                  line: row.lineNumber,
                                  quantity: row.quantity,
                                  name: [row.name, row.setCode, row.collectorNumber]
                                    .filter(Boolean)
                                    .join(" · "),
                                })}
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                className="shrink-0"
                                aria-pressed={fixingLineNumber === row.lineNumber}
                                aria-label={t("importCsv.pickCardFor", {
                                  line: row.lineNumber,
                                })}
                                disabled={preview.isPending || importRows.isPending}
                                onClick={() =>
                                  setFixingLineNumber(
                                    fixingLineNumber === row.lineNumber
                                      ? null
                                      : row.lineNumber,
                                  )
                                }
                              >
                                {t("importCsv.pickCard")}
                              </Button>
                            </li>
                          ))}
                        </ul>
                      </Callout>
                    )}
                    {fixingRow && (
                      <section className="flex min-h-0 flex-col gap-2">
                        <h3 className="text-sm font-medium">
                          {t("importCsv.pickCardTitle", {
                            line: fixingRow.lineNumber,
                            name: fixingRow.name,
                          })}
                        </h3>
                        <CardSearchPicker
                          key={fixingRow.lineNumber}
                          collectionGuid={collectionGuid}
                          initialQuery={fixingRow.name}
                          onSelect={(card) =>
                            pickCardForRow(fixingRow.lineNumber, card)
                          }
                        />
                      </section>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </DynamicDialog>
  );
}
