import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCollections } from "@/features/collections/api/use-collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { lookingForCardSearchQueryOptions } from "@/features/looking-for-list/api/looking-for-list";
import { publicGamesQueryOptions } from "@/features/trade-offers/api/public-trade-offers";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  LOOKING_FOR_DEFAULT_LANGUAGE,
  LOOKING_FOR_SEARCH_MIN_LENGTH,
  LOOKING_FOR_SEARCH_QUERY_MAX_LENGTH,
} from "@/lib/constants/looking-for-list";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { LookingForCardSearchProps } from "@/lib/interfaces/looking-for-list";
import {
  LOOKING_FOR_CARDS_MAX,
  canAddLookingForCard,
  lookingForCardKey,
  lookingForCardSubtitle,
} from "@magic-vault/shared";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function LookingForCardSearch({ selectedCards, disabled, onAdd }: LookingForCardSearchProps) {
  const { t } = useTranslation("org-profile");
  const { activeOrg } = useOrg();
  const { activeCollection } = useCollections();
  const gameSelectId = useId();
  const languageSelectId = useId();
  const searchId = useId();
  const { data: games = [] } = useQuery(publicGamesQueryOptions);
  const [chosenGameKey, setChosenGameKey] = useState<string | null>(null);
  const [chosenLanguage, setChosenLanguage] = useState<string | null>(null);
  const preferredGameKey = chosenGameKey ?? activeCollection?.game?.key;
  const game = games.find((candidate) => candidate.key === preferredGameKey) ?? games[0];
  const gameKey = game?.key ?? "";
  const languages = game?.languages ?? [];
  const language =
    chosenLanguage && languages.includes(chosenLanguage)
      ? chosenLanguage
      : languages.includes(LOOKING_FOR_DEFAULT_LANGUAGE)
        ? LOOKING_FOR_DEFAULT_LANGUAGE
        : (languages[0] ?? LOOKING_FOR_DEFAULT_LANGUAGE);
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const isSearching = debouncedQuery.length >= LOOKING_FOR_SEARCH_MIN_LENGTH;
  const { data, isFetching } = useQuery(
    lookingForCardSearchQueryOptions(activeOrg?.id, gameKey, language, debouncedQuery),
  );
  const results = isSearching ? (data ?? []) : [];
  const isListFull = selectedCards.length >= LOOKING_FOR_CARDS_MAX;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-x-1.5 gap-y-2.5">
        <div className="flex w-40 flex-col gap-1 max-sm:w-full">
          <label htmlFor={gameSelectId} className="text-xs text-foreground/70">
            {t("lookingFor.search.game")}
          </label>
          <Select
            value={gameKey}
            disabled={disabled}
            onValueChange={(next) => setChosenGameKey(next as string)}
          >
            <SelectTrigger id={gameSelectId} className="w-full">
              <SelectValue>{game?.name ?? gameKey}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {games.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {languages.length > 1 && (
          <div className="flex w-28 flex-col gap-1 max-sm:w-full">
            <label htmlFor={languageSelectId} className="text-xs text-foreground/70">
              {t("lookingFor.search.language")}
            </label>
            <Select
              value={language}
              disabled={disabled}
              onValueChange={(next) => setChosenLanguage(next as string)}
            >
              <SelectTrigger id={languageSelectId} className="w-full">
                <SelectValue>{language.toUpperCase()}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {languages.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label htmlFor={searchId} className="text-xs text-foreground/70">
            {t("lookingFor.search.label")}
          </label>
          <Input
            id={searchId}
            type="search"
            enterKeyHint="search"
            value={query}
            disabled={disabled}
            maxLength={LOOKING_FOR_SEARCH_QUERY_MAX_LENGTH}
            placeholder={t("lookingFor.search.placeholder")}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {isSearching && !isFetching ? t("lookingFor.search.results", { count: results.length }) : ""}
      </p>
      {isListFull && (
        <p className="text-xs text-foreground/70">
          {t("lookingFor.listFull", { max: LOOKING_FOR_CARDS_MAX })}
        </p>
      )}
      {results.length > 0 && (
        <ul className="flex max-h-72 flex-col divide-y divide-border overflow-y-auto rounded-lg bg-foreground/6">
          {results.map((option) => {
            const isOnList = selectedCards.some(
              (card) => lookingForCardKey(card) === lookingForCardKey(option),
            );
            return (
              <li key={lookingForCardKey(option)} className="flex items-center gap-2 p-2">
                <span className="aspect-[2.5/3.5] w-10 shrink-0 overflow-hidden rounded-sm md:w-8">
                  <CardImage src={option.imageUrl ?? undefined} alt="" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-control font-medium">{option.name}</span>
                  <span className="truncate text-xs text-foreground/70">
                    {lookingForCardSubtitle(option)}
                  </span>
                </div>
                {isOnList ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-foreground/70">
                    <IconCheck className="size-4" aria-hidden />
                    {t("lookingFor.search.onList")}
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disabled || !canAddLookingForCard(selectedCards, option)}
                    aria-label={t("lookingFor.search.addCard", { name: option.name })}
                    onClick={() => onAdd(option)}
                  >
                    <IconPlus />
                    {t("lookingFor.search.add")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {isSearching && !isFetching && results.length === 0 && (
        <p className="text-xs text-foreground/70">{t("lookingFor.search.noResults")}</p>
      )}
    </div>
  );
}
