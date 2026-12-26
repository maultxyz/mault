import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { LOOKING_FOR_CARD_SORTS, LOOKING_FOR_SEARCH_MAX_LENGTH } from "@magic-vault/shared";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SearchInput } from "@/components/ui/search-input";
import { SelectField } from "@/components/ui/select-field";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/collections";
import { LOOKING_FOR_ALL_GAMES_VALUE } from "@/lib/constants/looking-for";
import { SPACING } from "@/lib/constants/theme";
import type { LookingForListFilterFieldsProps } from "@/lib/interfaces/looking-for";

export function LookingForListFilterFields({ filters, games, onChange }: LookingForListFilterFieldsProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState(filters.search);
  const [openSheet, setOpenSheet] = useState<"game" | "sort" | null>(null);
  const debouncedSearch = useDebouncedValue(
    search.trim().slice(0, LOOKING_FOR_SEARCH_MAX_LENGTH),
    SEARCH_DEBOUNCE_MS,
  );
  useEffect(() => {
    if (debouncedSearch !== filters.search) onChange({ ...filters, search: debouncedSearch });
  }, [debouncedSearch, filters, onChange]);

  return (
    <View style={{ gap: SPACING.sm }}>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={t("lookingFor.list.searchPlaceholder")}
        accessibilityLabel={t("lookingFor.list.searchPlaceholder")}
        onClear={() => setSearch("")}
        clearAccessibilityLabel={t("search.clear")}
      />
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        {games.length > 1 ? (
          <View style={{ flex: 1 }}>
            <SelectField
              accessibilityLabel={t("lookingFor.list.game")}
              value={games.find((game) => game.key === filters.gameKey)?.name ?? t("lookingFor.list.allGames")}
              placeholder={t("lookingFor.list.allGames")}
              onPress={() => setOpenSheet("game")}
            />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <SelectField
            accessibilityLabel={t("lookingFor.list.sort")}
            value={t(`lookingFor.list.sorts.${filters.sort}`)}
            placeholder={t("lookingFor.list.sort")}
            onPress={() => setOpenSheet("sort")}
          />
        </View>
      </View>
      <OptionSheet
        visible={openSheet === "game"}
        title={t("lookingFor.list.game")}
        options={[
          { value: LOOKING_FOR_ALL_GAMES_VALUE, label: t("lookingFor.list.allGames") },
          ...games.map((game) => ({ value: game.key, label: game.name })),
        ]}
        selected={[filters.gameKey ?? LOOKING_FOR_ALL_GAMES_VALUE]}
        onSelect={(value) => {
          onChange({ ...filters, gameKey: value === LOOKING_FOR_ALL_GAMES_VALUE ? null : value });
          setOpenSheet(null);
        }}
        onClose={() => setOpenSheet(null)}
      />
      <OptionSheet
        visible={openSheet === "sort"}
        title={t("lookingFor.list.sort")}
        options={LOOKING_FOR_CARD_SORTS.map((sort) => ({
          value: sort,
          label: t(`lookingFor.list.sorts.${sort}`),
        }))}
        selected={[filters.sort]}
        onSelect={(value) => {
          onChange({ ...filters, sort: LOOKING_FOR_CARD_SORTS.find((sort) => sort === value) ?? filters.sort });
          setOpenSheet(null);
        }}
        onClose={() => setOpenSheet(null)}
      />
    </View>
  );
}
