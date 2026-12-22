import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { useCardFilterPanelItems } from "@/features/cards/api/use-card-filter-panel-items";
import { UnmatchedCardsFilterActions } from "@/features/scanner/components/unmatched-cards-filter-actions";
import { CARD_FILTER_PANEL_GROUPS, CARD_FILTER_PANEL_OPEN_BY_DEFAULT } from "@/lib/constants/cards";
import type { CardFilterPanelProps } from "@/lib/interfaces/cards";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function CardFilterPanel(props: CardFilterPanelProps) {
  const { t } = useTranslation("cards");
  const groupIdPrefix = useId();
  const items = useCardFilterPanelItems(props);
  const [query, setQuery] = useState("");
  const [openKeys, setOpenKeys] = useState<string[]>(() => [
    ...CARD_FILTER_PANEL_OPEN_BY_DEFAULT,
    ...items.filter((item) => item.summary !== null).map((item) => item.key),
  ]);
  const normalizedQuery = query.trim().toLowerCase();
  const visibleItems = normalizedQuery
    ? items.filter((item) => item.label.toLowerCase().includes(normalizedQuery))
    : items;
  const { unmatchedCount = 0, onShowUnmatched } = props;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {onShowUnmatched && unmatchedCount > 0 && (
        <UnmatchedCardsFilterActions count={unmatchedCount} onViewAll={onShowUnmatched} />
      )}
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("cardFilters.findFilter")}
        aria-label={t("cardFilters.findFilter")}
      />
      {visibleItems.length === 0 && (
        <p className="text-xs text-foreground/70" role="status">
          {t("cardFilters.noFilterMatches")}
        </p>
      )}
      {CARD_FILTER_PANEL_GROUPS.map((group) => {
        const groupItems = visibleItems.filter((item) => item.group === group);
        if (groupItems.length === 0) return null;
        return (
          <section key={group} aria-labelledby={`${groupIdPrefix}-${group}`} className="flex flex-col">
            <h3
              id={`${groupIdPrefix}-${group}`}
              className="text-2xs font-semibold tracking-wide text-foreground/70 uppercase"
            >
              {t(`cardFilters.groups.${group}`)}
            </h3>
            <Accordion
              multiple
              value={normalizedQuery ? groupItems.map((item) => item.key) : openKeys}
              onValueChange={(next) => {
                if (normalizedQuery) return;
                const groupKeys = new Set(groupItems.map((item) => item.key));
                setOpenKeys([
                  ...openKeys.filter((key) => !groupKeys.has(key)),
                  ...(next as string[]),
                ]);
              }}
            >
              {groupItems.map((item) => (
                <AccordionItem key={item.key} value={item.key}>
                  <AccordionTrigger className="py-2.5">
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
                      <span className="max-w-full truncate">{item.label}</span>
                      {item.summary && (
                        <span className="max-w-full truncate text-xs font-normal text-foreground/70">
                          {item.summary}
                        </span>
                      )}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-3">{item.renderContent()}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        );
      })}
    </div>
  );
}
