import { ListSearchInput } from "@/components/list-search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  TRADE_OFFER_LIST_SEARCH_MAX_LENGTH,
  TRADES_INBOX_KIND_ALL,
  TRADES_INBOX_STATE_ALL,
} from "@/lib/constants/trade-offers";
import type { TradesInboxViewProps } from "@/lib/interfaces/trade-offers";
import { TRADES_INBOX_KINDS, TRADES_INBOX_STATES } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function TradesInboxFilters({ inbox }: TradesInboxViewProps) {
  const { t } = useTranslation("common");
  const { filters, changeFilters } = inbox;
  const kindLabel = (kind: string) => t(`tradeOffers.inbox.filters.${kind}`);
  const stateLabel = (state: string) =>
    state === TRADES_INBOX_STATE_ALL ? t("tradeOffers.inbox.allStates") : t(`tradeOffers.inbox.states.${state}`);
  const kindValue = filters.kind ?? TRADES_INBOX_KIND_ALL;
  const stateValue = filters.state ?? TRADES_INBOX_STATE_ALL;

  return (
    <div className="flex flex-col gap-1.5">
      <ListSearchInput
        value={filters.search}
        onChange={(search) => changeFilters({ search })}
        placeholder={t("tradeOffers.inbox.searchPlaceholder")}
        maxLength={TRADE_OFFER_LIST_SEARCH_MAX_LENGTH}
      />
      <div className="grid grid-cols-2 gap-1.5">
        <Select
          value={kindValue}
          onValueChange={(next) =>
            changeFilters({ kind: TRADES_INBOX_KINDS.find((kind) => kind === next) ?? null })
          }
        >
          <SelectTrigger className="w-full" aria-label={t("tradeOffers.inbox.kindLabel")}>
            <SelectValue>{kindLabel(kindValue)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[TRADES_INBOX_KIND_ALL, ...TRADES_INBOX_KINDS].map((kind) => (
              <SelectItem key={kind} value={kind}>
                {kindLabel(kind)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={stateValue}
          onValueChange={(next) =>
            changeFilters({ state: TRADES_INBOX_STATES.find((state) => state === next) ?? null })
          }
        >
          <SelectTrigger className="w-full" aria-label={t("tradeOffers.inbox.stateLabel")}>
            <SelectValue>{stateLabel(stateValue)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {[TRADES_INBOX_STATE_ALL, ...TRADES_INBOX_STATES].map((state) => (
              <SelectItem key={state} value={state}>
                {stateLabel(state)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
