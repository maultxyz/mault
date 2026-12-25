import {
  ALL_GAMES_EXPORT_FILE_SLUG,
  buildGamesExport,
  gameInputFromExport,
  gamesExportFilename,
  parseGamesExport,
  planGamesImport,
  serializeGamesExport,
  type Game,
  type GamesImportPlan,
} from "@magic-vault/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useToast } from "@/components/ui/toast-provider";
import { createGame, updateGame } from "@/features/admin/api/games-admin";
import { gamesQueryOptions } from "@/features/games/api/games";
import { BIN_RULES_FILE_MIME_TYPES } from "@/lib/constants/rules";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { GamesImportSelection } from "@/lib/interfaces/admin-staff";

export function useGamesTransfer(games: Game[]) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showFailure = (message: string, error: unknown) =>
    showToast({ message: errorMessageWithReason(message, error, t), tone: "destructive" });

  const share = useMutation({
    mutationFn: async ({ exported, fileSlug }: { exported: Game[]; fileSlug: string }) => {
      const file = new File(Paths.cache, gamesExportFilename(fileSlug));
      if (file.exists) file.delete();
      file.create();
      file.write(serializeGamesExport(buildGamesExport(exported)));
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: file.name });
    },
    onError: (error) => showFailure(t("admin.cards.games.transfer.exportFailed"), error),
  });

  const runImport = useMutation({
    mutationFn: async (plan: GamesImportPlan) => {
      let imported = 0;
      let firstError: unknown = null;
      const tasks = [
        ...plan.updates.map(({ guid, game }) => () => updateGame(guid, gameInputFromExport(game))),
        ...plan.creates.map((game) => () => createGame(gameInputFromExport(game))),
      ];
      for (const task of tasks) {
        try {
          await task();
          imported++;
        } catch (error) {
          firstError ??= error;
        }
      }
      if (imported === 0 && firstError !== null) throw firstError;
      return { imported, failed: tasks.length - imported };
    },
    onSuccess: ({ imported, failed }) =>
      showToast(
        failed > 0
          ? { message: t("admin.cards.games.transfer.partiallyImported", { count: imported, failed }), tone: "destructive" }
          : { message: t("admin.cards.games.transfer.imported", { count: imported }), tone: "success" },
      ),
    onError: (error) => showFailure(t("admin.cards.games.transfer.importFailed"), error),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: gamesQueryOptions.queryKey });
      void queryClient.invalidateQueries({ queryKey: ["bins"] });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
    },
  });

  const confirmImport = (plan: GamesImportPlan) => {
    const updatedNames = plan.updates.map(({ game }) => game.name);
    const createdNames = plan.creates.map((game) => game.name);
    Alert.alert(
      t("admin.cards.games.transfer.confirmTitle"),
      [
        t("admin.cards.games.transfer.confirmDescription", { count: updatedNames.length, names: updatedNames.join(", ") }),
        createdNames.length > 0
          ? t("admin.cards.games.transfer.confirmCreates", { count: createdNames.length, names: createdNames.join(", ") })
          : null,
      ]
        .filter(Boolean)
        .join(" "),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("admin.cards.games.transfer.confirm", { count: updatedNames.length + createdNames.length }),
          style: "destructive",
          onPress: () => runImport.mutate(plan),
        },
      ],
    );
  };

  const pickFile = useMutation({
    mutationFn: async (): Promise<GamesImportSelection> => {
      const picked = await DocumentPicker.getDocumentAsync({ type: BIN_RULES_FILE_MIME_TYPES, copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return { status: "cancelled" };
      try {
        const parsed = parseGamesExport(await new File(asset.uri).text());
        return { status: "ready", plan: planGamesImport(parsed, games) };
      } catch {
        return { status: "invalid" };
      }
    },
    onSuccess: (selection) => {
      if (selection.status === "invalid") {
        showToast({ message: t("admin.cards.games.transfer.invalid"), tone: "destructive" });
      } else if (selection.status === "ready") {
        if (selection.plan.updates.length > 0) confirmImport(selection.plan);
        else runImport.mutate(selection.plan);
      }
    },
    onError: (error) => showFailure(t("admin.cards.games.transfer.importFailed"), error),
  });

  return {
    isImporting: runImport.isPending || pickFile.isPending,
    exportAll: () => share.mutate({ exported: games, fileSlug: ALL_GAMES_EXPORT_FILE_SLUG }),
    exportGame: (game: Game) => share.mutate({ exported: [game], fileSlug: game.key }),
    importFile: () => pickFile.mutate(),
  };
}
