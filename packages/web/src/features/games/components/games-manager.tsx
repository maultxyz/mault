import { SettingsSection } from "@/components/settings-section";
import { DeleteDialog } from "@/components/delete-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { deleteGame, gamesQueryOptions } from "@/features/games/api/games";
import type { Game } from "@magic-vault/shared";
import {
  buildGamesExport,
  downloadGamesExport,
} from "@/features/games/lib/games-export";
import {
  IconDownload,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import {
  GAME_EDITOR_BASE_PATH,
  GAMES_MANAGER_PAGE_SIZE,
  NEW_GAME_PATH,
} from "@/lib/constants/games";
import { ListPagination } from "@/components/list-pagination";
import { ListSearchInput } from "@/components/list-search-input";
import { gamesMatchingSearch } from "@/features/games/lib/games-search";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { Link } from "react-router-dom";
import { GamesTransferMenu } from "./games-transfer-menu";

export function GamesManager() {
  const { t } = useTranslation("games");
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<Game | null>(null);

  const gamesQuery = useQuery(gamesQueryOptions);
  const [search, setSearch] = useState("");
  const matchingGames = gamesMatchingSearch(gamesQuery.data ?? [], search);
  const gamesPagination = useClientPagination(
    matchingGames,
    GAMES_MANAGER_PAGE_SIZE,
  );
  const changeSearch = (nextSearch: string) => {
    setSearch(nextSearch);
    gamesPagination.setPage(1);
  };

  function setGames(games: Game[]) {
    queryClient.setQueryData(gamesQueryOptions.queryKey, games);
  }

  const deleteMutation = useMutation({
    mutationFn: (guid: string) => deleteGame(guid),
    onSuccess: (r, guid) => {
      if (!r.success) {
        toast.error(r.message || t("gamesManager.toasts.deleteError"));
        return;
      }
      setGames((gamesQuery.data ?? []).filter((g) => g.guid !== guid));
      queryClient.invalidateQueries({
        queryKey: collectionsQueryOptions.queryKey,
      });
      toast.success(t("gamesManager.toasts.deleteSuccess"));
    },
    onError: () => toast.error(t("gamesManager.toasts.deleteError")),
  });

  return (
    <SettingsSection
      heading={t("gamesManager.heading")}
      description={t("gamesManager.description")}
      action={
        <div className="flex items-center gap-1.5">
          <GamesTransferMenu games={gamesQuery.data ?? []} />
          <Button nativeButton={false} render={<Link to={NEW_GAME_PATH} />}>
            <IconPlus size={14} />
            {t("addGame")}
          </Button>
        </div>
      }
    >
      {!!gamesQuery.data?.length && (
        <div className="px-4 pt-2.5">
          <ListSearchInput
            value={search}
            onChange={changeSearch}
            placeholder={t("gamesManager.searchPlaceholder")}
          />
        </div>
      )}
      <div className="divide-y divide-border empty:hidden">
        {gamesQuery.isLoading && (
          <p className="text-sm text-foreground/70 text-center py-6">
            {t("gamesManager.loading")}
          </p>
        )}
        {gamesPagination.pageItems.map((game) => (
          <div key={game.guid} className="flex items-center gap-3 px-4 py-2.5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium truncate">{game.name}</p>
                <Badge variant={game.isActive ? "success" : "outline"}>
                  {game.isActive ? t("active") : t("inactive")}
                </Badge>
              </div>
              <p className="text-xs text-foreground/70 truncate">
                {game.key} ·{" "}
                {t("gamesManager.fieldCount", {
                  count: game.fieldDefinitions.length,
                })}
              </p>
            </div>
            <ButtonGroup>
              <Button
                size="icon"
                variant="outline"
                onClick={() =>
                  downloadGamesExport(buildGamesExport([game]), game.key)
                }
                aria-label={t("gamesManager.exportTitle")}
                title={t("gamesManager.exportTitle")}
              >
                <IconDownload size={14} />
              </Button>
              <Button
                size="icon"
                variant="outline"
                nativeButton={false}
                render={<Link to={`${GAME_EDITOR_BASE_PATH}/${game.guid}`} />}
                aria-label={t("gamesManager.editTitle")}
                title={t("gamesManager.editTitle")}
              >
                <IconPencil size={14} />
              </Button>
              <Button
                size="icon"
                variant="destructive"
                onClick={() => setDeleteTarget(game)}
                aria-label={t("gamesManager.deleteTitle")}
                title={t("gamesManager.deleteTitle")}
              >
                <IconTrash size={14} />
              </Button>
            </ButtonGroup>
          </div>
        ))}
        {gamesQuery.data?.length === 0 && (
          <p className="text-sm text-foreground/70 text-center py-6">
            {t("noGamesConfigured")}
          </p>
        )}
        {!!gamesQuery.data?.length && matchingGames.length === 0 && (
          <p role="status" className="text-sm text-foreground/70 text-center py-6">
            {t("gamesManager.noSearchMatches", { search: search.trim() })}
          </p>
        )}
      </div>
      <ListPagination pagination={gamesPagination} className="px-4 py-2.5" />

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("gamesManager.deleteDialog.title")}
        description={t("gamesManager.deleteDialog.description", {
          name: deleteTarget?.name ?? "",
        })}
        confirm={{ type: "name", name: deleteTarget?.name ?? "" }}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.guid);
        }}
      />
    </SettingsSection>
  );
}
