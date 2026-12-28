import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  lookingForCardSearchQueryOptions,
  lookingForMatchesQueryOptions,
} from "@/features/looking-for-list/api/looking-for-list";
import { useLookingForCatalogChoice } from "@/features/looking-for-list/api/use-looking-for-catalog-choice";
import { LookingForCatalogFields } from "@/features/looking-for-list/components/looking-for-catalog-fields";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  LOOKING_FOR_SEARCH_MIN_LENGTH,
  LOOKING_FOR_SEARCH_QUERY_MAX_LENGTH,
} from "@/lib/constants/looking-for-list";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { LookingForCardSearchProps } from "@/lib/interfaces/looking-for-list";
import { cn } from "@/lib/utils";
import {
  LOOKING_FOR_CARDS_MAX,
  lookingForCardKey,
  lookingForCardSubtitle,
} from "@magic-vault/shared";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function LookingForCardSearch({
  selectedCards,
  disabled,
  isUnlimited = false,
  resultsClassName = "max-h-72",
  renderExtraAction,
  onAdd,
}: LookingForCardSearchProps) {
  const { t } = useTranslation("org-profile");
  const { activeOrg } = useOrg();
  const searchId = useId();
  const catalog = useLookingForCatalogChoice();
  const { gameKey, language } = catalog;
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const isSearching = debouncedQuery.length >= LOOKING_FOR_SEARCH_MIN_LENGTH;
  const { data, isFetching } = useQuery(
    lookingForCardSearchQueryOptions(activeOrg?.id, gameKey, language, debouncedQuery),
  );
  const results = isSearching ? (data ?? []) : [];
  const isListFull = !isUnlimited && selectedCards.length >= LOOKING_FOR_CARDS_MAX;
  const matchesOptions = lookingForMatchesQueryOptions(activeOrg?.id, results);
  const { data: matches } = useQuery({
    ...matchesOptions,
    enabled: isUnlimited && matchesOptions.enabled !== false,
  });
  const listedKeys = new Set([...selectedCards, ...(matches?.cards ?? [])].map(lookingForCardKey));

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-x-1.5 gap-y-2.5">
        <LookingForCatalogFields choice={catalog} disabled={disabled} />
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
        <ul
          className={cn(
            "flex flex-col divide-y divide-border overflow-y-auto rounded-lg bg-foreground/6",
            resultsClassName,
          )}
        >
          {results.map((option) => {
            const isOnList = listedKeys.has(lookingForCardKey(option));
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
                {renderExtraAction?.(option)}
                {isOnList ? (
                  <span className="flex shrink-0 items-center gap-1 text-xs text-foreground/70">
                    <IconCheck className="size-4" aria-hidden />
                    {t("lookingFor.search.onList")}
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={disabled || isListFull}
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
