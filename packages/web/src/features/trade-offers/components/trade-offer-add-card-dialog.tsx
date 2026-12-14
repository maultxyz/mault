import { CardImage } from "@/components/card-image";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  publicGamesQueryOptions,
  tradeOfferCardNameSearchQueryOptions,
  tradeOfferCardPrintingsQueryOptions,
  tradeOfferCardSearchSetsQueryOptions,
} from "@/features/trade-offers/api/public-trade-offers";
import {
  tradeOfferCardOptionKey,
  tradeOfferCardOptionSetLine,
} from "@/features/trade-offers/lib/trade-offer-card-groups";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import {
  DEFAULT_OFFERED_CARD_VALUES,
  TRADE_OFFER_ADD_CARD_SKELETON_COUNT,
  TRADE_OFFER_ALL_SETS_VALUE,
  TRADE_OFFER_SEARCH_MIN_LENGTH,
} from "@/lib/constants/trade-offers";
import type {
  TradeOfferAddCardDialogProps,
  TradeOfferCardNameTileProps,
  TradeOfferPrintingTileProps,
  TradeOfferTileSkeletonsProps,
} from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CARD_CONDITIONS,
  TRADE_OFFER_CARD_QUANTITY_MAX,
  TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH,
  isCardCondition,
  tradeOfferOfferedCardFormSchema,
  type TradeOfferCardNameResult,
  type TradeOfferCardOption,
  type TradeOfferOfferedCardFormValues,
} from "@magic-vault/shared";
import { IconArrowLeft, IconCards, IconCheck, IconPlus, IconSearch } from "@tabler/icons-react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useId, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

function TradeOfferCardNameTile({ result, onOpen }: TradeOfferCardNameTileProps) {
  const { t } = useTranslation("cards");
  const { option, printingCount } = result;
  return (
    <li>
      <button
        type="button"
        aria-label={t("tradeOffers.addCard.chooseCard", { name: option.name, count: printingCount })}
        onClick={() => onOpen(result)}
        className="flex w-full flex-col gap-1 rounded-lg p-1 text-left outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="aspect-[2.5/3.5] w-full overflow-hidden rounded-md">
          <CardImage src={option.imageUrl} alt="" loading="lazy" />
        </span>
        <span className="line-clamp-2 text-xs font-medium">{option.name}</span>
        <span className="text-2xs text-foreground/70">
          {t("tradeOffers.addCard.printings", { count: printingCount })}
        </span>
      </button>
    </li>
  );
}

function TradeOfferPrintingTile({ option, isSelected, onSelect }: TradeOfferPrintingTileProps) {
  const { t } = useTranslation("cards");
  return (
    <li>
      <button
        type="button"
        aria-pressed={isSelected}
        aria-label={t("tradeOffers.addCard.choosePrinting", {
          name: option.name,
          printing: tradeOfferCardOptionSetLine(option),
        })}
        onClick={() => onSelect(option)}
        className={cn(
          "flex w-full flex-col gap-1 rounded-lg p-1 text-left outline-none hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring",
          isSelected && "bg-foreground/6 ring-2 ring-primary",
        )}
      >
        <span className="aspect-[2.5/3.5] w-full overflow-hidden rounded-md">
          <CardImage src={option.imageUrl} alt="" loading="lazy" />
        </span>
        <span className="line-clamp-2 text-xs font-medium">{option.setName || option.setCode.toUpperCase()}</span>
        <span className="truncate text-2xs text-foreground/70 tabular-nums">
          {[option.setCode.toUpperCase(), option.collectorNumber ? `#${option.collectorNumber}` : null]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </button>
    </li>
  );
}

function TradeOfferTileSkeletons({ minWidthClassName }: TradeOfferTileSkeletonsProps) {
  return (
    <ul className={cn("grid gap-2", minWidthClassName)} aria-hidden>
      {Array.from({ length: TRADE_OFFER_ADD_CARD_SKELETON_COUNT }, (_, index) => (
        <li key={index} className="flex flex-col gap-1 p-1">
          <Skeleton className="aspect-[2.5/3.5] w-full rounded-md" />
          <Skeleton className="h-3 w-3/4" />
        </li>
      ))}
    </ul>
  );
}

export function TradeOfferAddCardDialog({
  link,
  defaultGameKey,
  open,
  onOpenChange,
  onAdd,
}: TradeOfferAddCardDialogProps) {
  const { t } = useTranslation("cards");
  const gameSelectId = useId();
  const searchId = useId();
  const setSelectId = useId();
  const quantityId = useId();
  const conditionId = useId();
  const foilId = useId();
  const { data: games = [] } = useQuery(publicGamesQueryOptions);
  const [selectedGameKey, setSelectedGameKey] = useState<string | null>(null);
  const gameKey = selectedGameKey ?? defaultGameKey ?? games[0]?.key ?? "";
  const gameName = games.find((game) => game.key === gameKey)?.name ?? gameKey;
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const hasSearch = debouncedQuery.length >= TRADE_OFFER_SEARCH_MIN_LENGTH;
  const [setCode, setSetCode] = useState("");
  const sets = useQuery(tradeOfferCardSearchSetsQueryOptions(link, gameKey, debouncedQuery));
  const setOptions = hasSearch ? (sets.data ?? []) : [];
  const selectedSetName = setOptions.find((set) => set.code === setCode)?.name ?? setCode.toUpperCase();
  const search = useInfiniteQuery(tradeOfferCardNameSearchQueryOptions(link, gameKey, debouncedQuery, setCode));
  const results = useMemo(
    () => (hasSearch ? (search.data?.pages.flatMap((page) => page.results) ?? []) : []),
    [hasSearch, search.data],
  );
  const [openedCard, setOpenedCard] = useState<TradeOfferCardNameResult | null>(null);
  const printings = useInfiniteQuery(
    tradeOfferCardPrintingsQueryOptions(link, gameKey, openedCard?.option.name ?? ""),
  );
  const printingOptions = useMemo(
    () => printings.data?.pages.flatMap((page) => page.cards) ?? [],
    [printings.data],
  );
  const printingCount = printings.data?.pages[0]?.totalCount ?? openedCard?.printingCount ?? 0;
  const [selected, setSelected] = useState<TradeOfferCardOption | null>(null);
  const form = useForm<TradeOfferOfferedCardFormValues>({
    resolver: zodResolver(tradeOfferOfferedCardFormSchema),
    defaultValues: DEFAULT_OFFERED_CARD_VALUES,
  });
  const { errors } = form.formState;

  const openCard = (result: TradeOfferCardNameResult) => {
    setOpenedCard(result);
    setSelected(result.printingCount === 1 ? result.option : null);
  };
  const closeCard = () => {
    setOpenedCard(null);
    setSelected(null);
    form.reset(DEFAULT_OFFERED_CARD_VALUES);
  };
  const changeOpen = (next: boolean) => {
    if (!next) {
      setQuery("");
      setSetCode("");
      closeCard();
    }
    onOpenChange(next);
  };
  const add = form.handleSubmit((values) => {
    if (!selected) return;
    onAdd({ option: selected, ...values });
    changeOpen(false);
  });

  return (
    <Dialog drawerOnMobile={false} open={open} onOpenChange={changeOpen}>
      <DialogContent className="flex max-h-[min(90dvh,48rem)] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{openedCard ? openedCard.option.name : t("tradeOffers.addCard.title")}</DialogTitle>
          <DialogDescription>
            {openedCard
              ? t("tradeOffers.addCard.printingsDescription", { count: printingCount })
              : t("tradeOffers.addCard.description")}
          </DialogDescription>
        </DialogHeader>

        {openedCard ? (
          <form
            className="flex min-h-0 flex-1 flex-col gap-3"
            onSubmit={(event) => {
              event.stopPropagation();
              void add(event);
            }}
          >
            <Button type="button" variant="ghost" className="self-start" onClick={closeCard}>
              <IconArrowLeft />
              {t("tradeOffers.addCard.back")}
            </Button>
            <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)] sm:overflow-hidden">
              <div className="flex min-h-0 flex-col gap-2 sm:overflow-y-auto">
                {printings.isPending ? (
                  <TradeOfferTileSkeletons minWidthClassName="grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))]" />
                ) : (
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
                    {printingOptions.map((option) => (
                      <TradeOfferPrintingTile
                        key={tradeOfferCardOptionKey(option)}
                        option={option}
                        isSelected={!!selected && tradeOfferCardOptionKey(option) === tradeOfferCardOptionKey(selected)}
                        onSelect={setSelected}
                      />
                    ))}
                  </ul>
                )}
                {printings.hasNextPage && (
                  <Button
                    type="button"
                    variant="outline"
                    className="self-center"
                    disabled={printings.isFetchingNextPage}
                    onClick={() => void printings.fetchNextPage()}
                  >
                    <IconPlus />
                    {t("tradeOffers.addCard.showMorePrintings")}
                  </Button>
                )}
              </div>
              <div className="flex flex-col gap-3 max-sm:border-t max-sm:pt-3 sm:border-l sm:pl-3">
                {selected ? (
                  <div className="flex gap-2.5 sm:flex-col">
                    <div className="aspect-[2.5/3.5] w-24 shrink-0 overflow-hidden rounded-md sm:w-full">
                      <CardImage src={selected.imageUrl} alt={selected.name} />
                    </div>
                    <p className="text-xs text-foreground/70">{tradeOfferCardOptionSetLine(selected)}</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-foreground/6 p-4 text-center">
                    <IconCards aria-hidden className="size-5 text-foreground/70" />
                    <p className="text-xs text-foreground/70">{t("tradeOffers.addCard.choosePrintingHint")}</p>
                  </div>
                )}
                <div className="grid grid-cols-[minmax(0,5rem)_minmax(0,1fr)] gap-2">
                  <Field data-invalid={!!errors.quantity}>
                    <FieldLabel htmlFor={quantityId}>{t("tradeOffers.addCard.quantity")}</FieldLabel>
                    <Input
                      id={quantityId}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={TRADE_OFFER_CARD_QUANTITY_MAX}
                      {...form.register("quantity", { valueAsNumber: true })}
                    />
                    <FieldError errors={[errors.quantity]} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={conditionId}>{t("condition.label")}</FieldLabel>
                    <Controller
                      control={form.control}
                      name="condition"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={(next) => {
                            if (isCardCondition(next)) field.onChange(next);
                          }}
                        >
                          <SelectTrigger id={conditionId} className="w-full">
                            <SelectValue>{t(`condition.names.${field.value}`)}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {CARD_CONDITIONS.map((condition) => (
                              <SelectItem key={condition} value={condition}>
                                {t(`condition.names.${condition}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </Field>
                </div>
                <Controller
                  control={form.control}
                  name="isFoil"
                  render={({ field }) => (
                    <span className="flex items-center gap-2">
                      <Checkbox
                        id={foilId}
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                      />
                      <label htmlFor={foilId} className="text-control">
                        {t("foil")}
                      </label>
                    </span>
                  )}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => changeOpen(false)}>
                {t("tradeOffers.addCard.cancel")}
              </Button>
              <Button type="submit" disabled={!selected}>
                <IconCheck />
                {t("tradeOffers.addCard.add")}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-2 max-sm:grid-cols-1">
              <Field>
                <FieldLabel htmlFor={gameSelectId}>{t("tradeOffers.game")}</FieldLabel>
                <Select
                  value={gameKey}
                  onValueChange={(next) => {
                    setSelectedGameKey(next as string);
                    setSetCode("");
                  }}
                >
                  <SelectTrigger id={gameSelectId} className="w-full">
                    <SelectValue>{gameName}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {games.map((game) => (
                      <SelectItem key={game.key} value={game.key}>
                        {game.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor={searchId}>{t("tradeOffers.searchLabel")}</FieldLabel>
                <Input
                  id={searchId}
                  type="search"
                  enterKeyHint="search"
                  autoFocus
                  autoComplete="off"
                  value={query}
                  maxLength={TRADE_OFFER_SEARCH_QUERY_MAX_LENGTH}
                  placeholder={t("tradeOffers.searchPlaceholder")}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSetCode("");
                  }}
                />
              </Field>
            </div>
            {(setOptions.length > 1 || setCode) && (
              <Field>
                <FieldLabel htmlFor={setSelectId}>{t("tradeOffers.addCard.setLabel")}</FieldLabel>
                <Select
                  value={setCode || TRADE_OFFER_ALL_SETS_VALUE}
                  onValueChange={(next) => setSetCode(next === TRADE_OFFER_ALL_SETS_VALUE ? "" : (next as string))}
                >
                  <SelectTrigger id={setSelectId} className="w-full sm:max-w-sm">
                    <SelectValue>
                      {setCode
                        ? t("tradeOffers.addCard.setOption", { name: selectedSetName, code: setCode.toUpperCase() })
                        : t("tradeOffers.addCard.allSets", { count: setOptions.length })}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={TRADE_OFFER_ALL_SETS_VALUE}>
                      {t("tradeOffers.addCard.allSets", { count: setOptions.length })}
                    </SelectItem>
                    {setOptions.map((set) => (
                      <SelectItem key={set.code} value={set.code}>
                        {t("tradeOffers.addCard.setOption", { name: set.name, code: set.code.toUpperCase() })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
            <p role="status" className="sr-only">
              {hasSearch && !search.isFetching ? t("tradeOffers.searchResults", { count: results.length }) : ""}
            </p>
            <div className="flex min-h-64 flex-col gap-3 overflow-y-auto">
              {!hasSearch ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg bg-foreground/6 p-6 text-center">
                  <IconSearch aria-hidden className="size-5 text-foreground/70" />
                  <p className="text-xs text-foreground/70">
                    {t("tradeOffers.addCard.prompt", { count: TRADE_OFFER_SEARCH_MIN_LENGTH })}
                  </p>
                </div>
              ) : search.isPending ? (
                <TradeOfferTileSkeletons minWidthClassName="grid-cols-[repeat(auto-fill,minmax(7rem,1fr))]" />
              ) : results.length === 0 ? (
                <p className="rounded-lg bg-foreground/6 p-6 text-center text-xs text-foreground/70">
                  {t("tradeOffers.noSearchResults")}
                </p>
              ) : (
                <>
                  <ul className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
                    {results.map((result) => (
                      <TradeOfferCardNameTile
                        key={tradeOfferCardOptionKey(result.option)}
                        result={result}
                        onOpen={openCard}
                      />
                    ))}
                  </ul>
                  {search.hasNextPage && (
                    <Button
                      type="button"
                      variant="outline"
                      className="self-center"
                      disabled={search.isFetchingNextPage}
                      onClick={() => void search.fetchNextPage()}
                    >
                      <IconPlus />
                      {t("tradeOffers.addCard.showMore")}
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
