import { useQuery } from "@tanstack/react-query";
import { gamesMatchingSearch } from "@magic-vault/shared";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { Pill } from "@/components/ui/pill";
import { SearchInput } from "@/components/ui/search-input";
import { useGamesTransfer } from "@/features/admin/api/use-games-transfer";
import { useMobileStaffToolsEnabled } from "@/features/admin/api/use-mobile-staff-tools-enabled";
import { gamesQueryOptions } from "@/features/games/api/games";
import { SPACING } from "@/lib/constants/theme";

export function GamesListPanel() {
  const { t } = useTranslation();
  const games = useQuery(gamesQueryOptions);
  const hasStaffTools = useMobileStaffToolsEnabled();
  const [search, setSearch] = useState("");
  const visibleGames = gamesMatchingSearch(games.data ?? [], hasStaffTools ? search : "");
  const transfer = useGamesTransfer(games.data ?? []);
  return (
    <View style={{ gap: SPACING.md }}>
      <AppText size="xs" tone="secondary">
        {t("admin.cards.games.description")}
      </AppText>
      <Button icon="plus" label={t("admin.cards.games.addGame")} onPress={() => router.push("/admin/games/new")} />
      {hasStaffTools ? (
        <>
          <ListGroup>
            <ListRow
              icon="upload"
              title={t("admin.cards.games.transfer.import")}
              subtitle={transfer.isImporting ? t("admin.cards.games.transfer.importing") : undefined}
              disabled={transfer.isImporting || !games.data}
              onPress={transfer.importFile}
            />
            <ListRow
              icon="download"
              title={t("admin.cards.games.transfer.exportAll")}
              disabled={!games.data?.length}
              onPress={transfer.exportAll}
            />
          </ListGroup>
          <SearchInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("admin.cards.games.searchPlaceholder")}
            accessibilityLabel={t("admin.cards.games.searchPlaceholder")}
          />
        </>
      ) : null}
      {games.isError ? <Callout tone="destructive" title={t("admin.cards.games.loadFailed")} error={games.error} /> : null}
      {games.isLoading ? (
        <ListSkeleton rows={4} leading="none" hasSubtitle />
      ) : games.data && games.data.length === 0 ? (
        <EmptyState icon="game" title={t("admin.cards.games.empty")} />
      ) : games.data && visibleGames.length === 0 ? (
        <EmptyState icon="search" title={t("admin.cards.games.noSearchMatches", { search: search.trim() })} />
      ) : (
        <ListGroup>
          {visibleGames.map((game) => {
            const status = game.isActive ? t("admin.cards.games.active") : t("admin.cards.games.inactive");
            return (
              <ListRow
                key={game.guid}
                title={game.name}
                subtitle={`${game.key} · ${t("admin.cards.games.fieldCount", { count: game.fieldDefinitions.length })}`}
                right={<Pill label={status} tone={game.isActive ? "success" : "neutral"} />}
                onPress={() => router.push(`/admin/games/${game.guid}`)}
                onLongPress={hasStaffTools ? () => transfer.exportGame(game) : undefined}
                longPressLabel={hasStaffTools ? t("admin.cards.games.transfer.exportOne", { name: game.name }) : undefined}
              />
            );
          })}
        </ListGroup>
      )}
    </View>
  );
}
