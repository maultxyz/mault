import { EmptyState } from "@/components/empty-state";
import { ListPagination } from "@/components/list-pagination";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOrg } from "@/features/companies/api/use-organization";
import { listCards, revectorizeCard } from "@/lib/api/admin";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import {
  IconCards,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import { appLocale } from "@/lib/format";

export function CardDatabaseManager() {
  const { t } = useTranslation("admin");
  const { activeOrg } = useOrg();
  const [cardSearch, setCardSearch] = useState("");
  const [cardSearchInput, setCardSearchInput] = useState("");
  const [cardPage, setCardPage] = useState(1);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [revectorizingIds, setRevectorizingIds] = useState<Set<string>>(
    new Set(),
  );

  const cardsQuery = useQuery({
    queryKey: ["admin", "cards", cardPage, cardSearch],
    queryFn: () => listCards(cardPage, cardSearch).then((r) => r.data),
    staleTime: 30_000,
    enabled: !!activeOrg && !!cardSearch,
  });

  const totalPages = cardsQuery.data
    ? Math.max(1, Math.ceil(cardsQuery.data.total / cardsQuery.data.limit))
    : 1;

  function handleSearchInput(value: string) {
    setCardSearchInput(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setCardSearch(value.trim());
      setCardPage(1);
    }, SEARCH_DEBOUNCE_MS);
  }

  async function handleRevectorize(cardId: string, name: string) {
    setRevectorizingIds((prev) => new Set(prev).add(cardId));
    try {
      const result = await revectorizeCard(cardId);
      toast.success(result.message);
      cardsQuery.refetch();
    } catch {
      toast.error(t("toasts.revectorizeError", { name }));
    } finally {
      setRevectorizingIds((prev) => {
        const next = new Set(prev);
        next.delete(cardId);
        return next;
      });
    }
  }

  return (
    <SettingsSection
      heading={t("cardDatabase.heading")}
      badge={
        cardsQuery.data && (
          <span className="text-xs text-foreground/70 tabular-nums">
            {t("cardDatabase.cardCount", { count: cardsQuery.data.total })}
          </span>
        )
      }
      action={
        <Input
          placeholder={t("cardDatabase.searchPlaceholder")}
          aria-label={t("cardDatabase.searchLabel")}
          value={cardSearchInput}
          onChange={(e) => handleSearchInput(e.target.value)}
          className="max-w-48"
        />
      }
    >
      <div className="flex h-80 flex-col overflow-hidden">
        {cardsQuery.data && (
          <ListPagination
            alignsEnd
            className="border-b px-4 py-2"
            pagination={{
              page: cardPage,
              pageCount: totalPages,
              setPage: setCardPage,
              from: (cardPage - 1) * cardsQuery.data.limit + 1,
              to:
                (cardPage - 1) * cardsQuery.data.limit +
                cardsQuery.data.cards.length,
              total: cardsQuery.data.total,
            }}
          />
        )}
        <div className="min-h-0 divide-y divide-border overflow-y-auto">
          {!cardSearch && (
            <EmptyState
              size="compact"
              icon={IconSearch}
              title={t("cardDatabase.searchPrompt")}
            />
          )}
          {cardsQuery.isLoading && (
            <p className="text-sm text-foreground/70 text-center py-6">
              {t("loading")}
            </p>
          )}
          {cardsQuery.isError && (
            <p role="alert" className="text-sm text-destructive text-center py-6">
              {t("cardDatabase.loadError")}
            </p>
          )}
          {cardsQuery.data?.cards.map((card) => (
            <div
              key={card.cardId}
              className="flex items-center gap-3 px-4 py-2"
            >
              <p className="text-xs font-medium flex-1 min-w-0 truncate">
                {card.name}
              </p>
              <p className="text-xs text-foreground/70 font-mono shrink-0">
                {card.gameKey.toUpperCase()} · {card.setCode.toUpperCase()}
                {card.lang !== "en" ? ` · ${card.lang.toUpperCase()}` : ""}
              </p>
              <p className="text-xs text-foreground/70 tabular-nums shrink-0 hidden sm:block">
                {new Date(card.updatedAt).toLocaleDateString(appLocale())}
              </p>
              <Button
                size="icon"
                variant="ghost"
                disabled={revectorizingIds.has(card.cardId)}
                onClick={() => handleRevectorize(card.cardId, card.name)}
                title={t("cardDatabase.revectorizeTitle")}
                aria-label={t("cardDatabase.revectorizeTitle")}
              >
                <IconRefresh
                  className={
                    revectorizingIds.has(card.cardId) ? "animate-spin" : ""
                  }
                />
              </Button>
            </div>
          ))}
          {cardsQuery.data?.cards.length === 0 && (
            <EmptyState
              size="compact"
              icon={IconCards}
              title={t("cardDatabase.empty")}
            />
          )}
        </div>

        {cardsQuery.data && (
          <ListPagination
            alignsEnd
            className="border-t px-4 py-2"
            pagination={{
              page: cardPage,
              pageCount: totalPages,
              setPage: setCardPage,
              from: (cardPage - 1) * cardsQuery.data.limit + 1,
              to:
                (cardPage - 1) * cardsQuery.data.limit +
                cardsQuery.data.cards.length,
              total: cardsQuery.data.total,
            }}
          />
        )}
      </div>
    </SettingsSection>
  );
}
