import { CARD_FILTER_SEARCH_PARAM_NAMES } from "@/lib/constants/cards";
import {
  SET_COMPLETION_GOAL_PARAM,
  SET_COMPLETION_OWNERSHIP_PARAM,
  SET_COMPLETION_PAGE_PARAM,
  SET_COMPLETION_SEARCH_PARAM,
  SET_COMPLETION_SORT_PARAM,
  SET_COMPLETION_STATUS_PARAM,
} from "@/lib/constants/set-completion";
import { writeCardFiltersToSearchParams } from "@/lib/card-search-params";
import {
  EMPTY_CARD_FILTERS,
  SET_CARD_OWNERSHIPS,
  SET_CARD_SORTS,
  SET_COMPLETION_GOALS,
  SET_COMPLETION_SORTS,
  SET_COMPLETION_STATUSES,
  type CardFilters,
  type SetCardOwnership,
  type SetCompletionCardQuery,
  type SetCompletionListQuery,
} from "@magic-vault/shared";
import { useLocation, useSearchParams } from "react-router-dom";

function choiceOf<T extends string>(choices: readonly T[], value: string | null): T {
  return choices.find((choice) => choice === value) ?? choices[0];
}

export function useSetCompletionParams() {
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const page = Math.max(Math.floor(Number(params.get(SET_COMPLETION_PAGE_PARAM))) || 1, 1);
  const search = params.get(SET_COMPLETION_SEARCH_PARAM) ?? "";
  const sort = params.get(SET_COMPLETION_SORT_PARAM);

  const goal = choiceOf(SET_COMPLETION_GOALS, params.get(SET_COMPLETION_GOAL_PARAM));

  const setParam = (key: string, value: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(SET_COMPLETION_PAGE_PARAM);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true, state },
    );

  const listQuery: SetCompletionListQuery = {
    search,
    status: choiceOf(SET_COMPLETION_STATUSES, params.get(SET_COMPLETION_STATUS_PARAM)),
    sort: choiceOf(SET_COMPLETION_SORTS, sort),
    goal,
  };
  const cardQuery: SetCompletionCardQuery = {
    search,
    ownership: choiceOf(SET_CARD_OWNERSHIPS, params.get(SET_COMPLETION_OWNERSHIP_PARAM)),
    sort: choiceOf(SET_CARD_SORTS, sort),
    goal,
  };

  const clearParams = (keys: readonly string[]) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const key of [...keys, SET_COMPLETION_PAGE_PARAM]) next.delete(key);
        return next;
      },
      { replace: true, state },
    );

  const filterKeys = [
    SET_COMPLETION_STATUS_PARAM,
    SET_COMPLETION_OWNERSHIP_PARAM,
    ...CARD_FILTER_SEARCH_PARAM_NAMES,
  ];
  const clearFilters = () => clearParams(filterKeys);
  const clearSearchAndFilters = () => clearParams([SET_COMPLETION_SEARCH_PARAM, ...filterKeys]);

  const setCardFilters = (filters: CardFilters) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(SET_COMPLETION_PAGE_PARAM);
        writeCardFiltersToSearchParams(next, filters);
        return next;
      },
      { replace: true, state },
    );

  const showMissingCards = (rarity?: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(SET_COMPLETION_SEARCH_PARAM);
        next.delete(SET_COMPLETION_PAGE_PARAM);
        writeCardFiltersToSearchParams(next, { ...EMPTY_CARD_FILTERS, rarities: rarity ? [rarity] : [] });
        next.set(SET_COMPLETION_OWNERSHIP_PARAM, "missing" satisfies SetCardOwnership);
        return next;
      },
      { replace: true, state },
    );

  const setPage = (nextPage: number) =>
    setParam(SET_COMPLETION_PAGE_PARAM, nextPage > 1 ? String(nextPage) : null);

  return { page, setPage, goal, listQuery, cardQuery, setParam, setCardFilters, showMissingCards, clearFilters, clearSearchAndFilters };
}
