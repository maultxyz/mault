import { DeferredSearchInput } from "@/components/deferred-search-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LOOKING_FOR_ALL_GAMES_VALUE } from "@/lib/constants/looking-for-list";
import type { LookingForListToolbarProps } from "@/lib/interfaces/looking-for-list";
import {
  LOOKING_FOR_CARD_SORTS,
  LOOKING_FOR_SEARCH_MAX_LENGTH,
  type LookingForCardSort,
} from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function LookingForListToolbar({ request, games, onChange }: LookingForListToolbarProps) {
  const { t } = useTranslation("cards");
  const selectedGame = games.find((game) => game.key === request.gameKey);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <DeferredSearchInput
        value={request.search}
        onValueChange={(search) => onChange({ ...request, search: search.trim(), page: 1 })}
        placeholder={t("lookingFor.list.searchPlaceholder")}
        maxLength={LOOKING_FOR_SEARCH_MAX_LENGTH}
        variant="responsive"
        className="min-w-48 max-md:basis-full md:max-w-sm"
      />
      {games.length > 1 && (
        <Select
          value={request.gameKey ?? LOOKING_FOR_ALL_GAMES_VALUE}
          onValueChange={(value) =>
            onChange({
              ...request,
              gameKey: value === LOOKING_FOR_ALL_GAMES_VALUE ? null : (value as string),
              page: 1,
            })
          }
        >
          <SelectTrigger className="w-auto max-md:flex-1" aria-label={t("lookingFor.list.game")}>
            <SelectValue>{selectedGame?.name ?? t("lookingFor.list.allGames")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={LOOKING_FOR_ALL_GAMES_VALUE}>
              {t("lookingFor.list.allGames")}
            </SelectItem>
            {games.map((game) => (
              <SelectItem key={game.key} value={game.key}>
                {game.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select
        value={request.sort}
        onValueChange={(sort) =>
          onChange({ ...request, sort: sort as LookingForCardSort, page: 1 })
        }
      >
        <SelectTrigger className="w-auto max-md:flex-1" aria-label={t("lookingFor.list.sort")}>
          <SelectValue>{t(`lookingFor.list.sorts.${request.sort}`)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {LOOKING_FOR_CARD_SORTS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {t(`lookingFor.list.sorts.${sort}`)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
