import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  catalogSearchGameKey,
  COLLECTION_CSV_IMPORT_MAX_ROWS,
  parseLookingForImport,
  type LookingForCsvImportRequest,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import {
  importLookingForCards,
  lookingForImportPreviewQueryOptions,
  lookingForListKeys,
} from "@/features/looking-for/api/looking-for-list";
import { LookingForImportReview } from "@/features/looking-for/components/looking-for-import-review";
import { useCatalogGames } from "@/features/search/api/use-catalog-games";
import { useActiveOrgId } from "@/hooks/use-org";
import { COLLECTION_CSV_IMPORT_MIME_TYPES } from "@/lib/constants/collections";
import { LOOKING_FOR_IMPORT_DEFAULT_VALUES } from "@/lib/constants/looking-for";
import type {
  LookingForImportFile,
  LookingForImportFormValues,
  LookingForImportPreviewRequest,
} from "@/lib/interfaces/looking-for";

export default function LookingForImportScreen() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const { catalogGames } = useCatalogGames();
  const [selectedGameKey, setSelectedGameKey] = useState<string | null>(null);
  const [pickingGame, setPickingGame] = useState(false);
  const [file, setFile] = useState<LookingForImportFile | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [previewRequest, setPreviewRequest] = useState<LookingForImportPreviewRequest | null>(null);
  const form = useForm<LookingForImportFormValues>({ defaultValues: LOOKING_FOR_IMPORT_DEFAULT_VALUES });
  const typedText = useWatch({ control: form.control, name: "text" });
  const text = file?.text ?? typedText;
  const list = useMemo(() => parseLookingForImport(text), [text]);
  const game =
    catalogGames.find((candidate) => catalogSearchGameKey(candidate) === selectedGameKey) ?? catalogGames[0] ?? null;
  const preview = useQuery(lookingForImportPreviewQueryOptions(orgId, previewRequest));
  const newCardCount = preview.data?.newCardCount ?? 0;
  const importCards = useMutation({
    mutationFn: ({ gameKey, lang, rows }: LookingForCsvImportRequest) => importLookingForCards({ gameKey, lang, rows }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: lookingForListKeys.root(orgId) });
      showToast({ tone: "success", message: t("lookingFor.import.added", { count: result.newCardCount }) });
      router.back();
    },
  });

  const pickFile = async () => {
    setReadFailed(false);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: COLLECTION_CSV_IMPORT_MIME_TYPES,
        copyToCacheDirectory: true,
      });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return;
      setFile({ fileName: asset.name, text: await new File(asset.uri).text() });
    } catch {
      setReadFailed(true);
    }
  };

  const editList = () => {
    importCards.reset();
    setPreviewRequest(null);
  };

  return (
    <Screen
      header={
        <PageHeader
          title={t("lookingFor.import.title")}
          subtitle={t("lookingFor.import.description")}
          onBack={() => (previewRequest ? editList() : router.back())}
        />
      }
      footer={
        previewRequest ? (
          <Button
            size="lg"
            label={t("lookingFor.import.add", { count: newCardCount })}
            loading={importCards.isPending}
            disabled={newCardCount === 0}
            onPress={() => importCards.mutate(previewRequest)}
          />
        ) : (
          <Button
            size="lg"
            label={t("lookingFor.import.check")}
            disabled={!game || list.rows.length === 0}
            onPress={() =>
              game &&
              setPreviewRequest({ id: Date.now(), gameKey: game.gameKey, lang: game.lang, rows: list.rows })
            }
          />
        )
      }
    >
      {previewRequest ? (
        <>
          {importCards.isError ? (
            <Callout tone="destructive" title={t("lookingFor.trade.updateFailed")} />
          ) : null}
          <LookingForImportReview preview={preview} />
        </>
      ) : (
        <>
          <SelectField
            label={t("lookingFor.picker.gameLabel")}
            value={game?.gameName ?? null}
            placeholder={t("lookingFor.picker.gameLabel")}
            onPress={() => setPickingGame(true)}
          />
          {file ? (
            <AppText numberOfLines={1}>{file.fileName}</AppText>
          ) : (
            <Controller
              control={form.control}
              name="text"
              render={({ field }) => (
                <TextField
                  label={t("lookingFor.import.listLabel")}
                  placeholder={t("lookingFor.import.listPlaceholder")}
                  multiline
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                />
              )}
            />
          )}
          <Button
            variant="secondary"
            icon={file ? undefined : "upload"}
            label={t(file ? "lookingFor.import.removeFile" : "lookingFor.import.chooseFile")}
            onPress={() => (file ? setFile(null) : void pickFile())}
          />
          {readFailed ? <Callout tone="destructive" title={t("lookingFor.import.readFailed")} /> : null}
          {!list.hasNameColumn ? (
            <Callout tone="destructive" title={t("lookingFor.import.noNameColumn")} />
          ) : text.trim() ? (
            <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
              {list.rows.length > 0
                ? t("lookingFor.import.rows", { count: list.rows.length })
                : t("lookingFor.import.empty")}
            </AppText>
          ) : null}
          {list.isOverRowLimit ? (
            <Callout
              tone="warning"
              title={t("lookingFor.import.overLimit", { max: COLLECTION_CSV_IMPORT_MAX_ROWS })}
            />
          ) : null}
          {list.unrecognizedLanguages.length > 0 ? (
            <Callout
              tone="warning"
              title={t("lookingFor.import.unrecognizedLanguages", { values: list.unrecognizedLanguages.join(", ") })}
            />
          ) : null}
        </>
      )}
      <OptionSheet
        visible={pickingGame}
        title={t("lookingFor.picker.gameLabel")}
        options={catalogGames.map((candidate) => ({
          value: catalogSearchGameKey(candidate),
          label: candidate.gameName,
        }))}
        selected={game ? [catalogSearchGameKey(game)] : []}
        onSelect={(gameKey) => {
          setSelectedGameKey(gameKey);
          setPickingGame(false);
        }}
        onClose={() => setPickingGame(false)}
      />
    </Screen>
  );
}
