import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileFilterChip } from "@/components/mobile-filter-chip";
import {
  MOBILE_FINISH_FILTER_CHIPS,
  MOBILE_QUICK_FILTER_PICKER_MIN_OPTIONS,
} from "@/lib/constants/collections";
import {
  MOBILE_FILTER_CHIP_ACTIVE_CLASS,
  MOBILE_FILTER_CHIP_CLASS,
  MOBILE_FILTER_CHIP_IDLE_CLASS,
} from "@/lib/constants/nav";
import type { MobileCardQuickFilterChipsProps } from "@/lib/interfaces/collections";
import { cn } from "@/lib/utils";
import { EMPTY_CARD_FILTERS, isPlayedConditionsFilter, PLAYED_CARD_CONDITIONS } from "@magic-vault/shared";
import { IconChevronDown } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

function toggled(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function MobileCardQuickFilterChips({
  filters,
  onFiltersChange,
  stats,
  offersNeedsReview = true,
}: MobileCardQuickFilterChipsProps) {
  const { t } = useTranslation("collections");
  const { t: tScanner } = useTranslation("scanner");
  const hasPlayedCards =
    !stats?.conditions.length ||
    stats.conditions.some(
      ({ key, count }) => count > 0 && PLAYED_CARD_CONDITIONS.some((played) => played === key),
    );
  const hasBothFinishes = !stats || stats.foilCount > 0 === stats.nonFoilCount > 0;
  const showsPlayed = isPlayedConditionsFilter(filters.conditions);
  const setOptions = (stats?.sets ?? [])
    .filter(({ code }) => !!code)
    .map(({ code, name, count }) => ({ value: code, label: name || code.toUpperCase(), count }));
  const rarityOptions = (stats?.rarities ?? []).map(({ key, label, count }) => ({ value: key, label, count }));
  const pickers = [
    {
      key: "sets" as const,
      title: t("quickFilters.set"),
      options: setOptions,
      selected: filters.sets,
      onToggle: (value: string) => onFiltersChange({ ...filters, sets: toggled(filters.sets, value) }),
    },
    {
      key: "rarities" as const,
      title: t("quickFilters.rarity"),
      options: rarityOptions,
      selected: filters.rarities,
      onToggle: (value: string) => onFiltersChange({ ...filters, rarities: toggled(filters.rarities, value) }),
    },
  ];
  return (
    <>
      {(offersNeedsReview || filters.needsAttention) && (
        <MobileFilterChip
          label={tScanner("mobileMonitor.needsReview")}
          isSelected={filters.needsAttention}
          onToggle={() => onFiltersChange({ ...filters, needsAttention: !filters.needsAttention })}
        />
      )}
      {(hasBothFinishes || filters.finish !== EMPTY_CARD_FILTERS.finish) &&
        MOBILE_FINISH_FILTER_CHIPS.map((finish) => (
          <MobileFilterChip
            key={finish}
            label={tScanner(`mobileMonitor.finishes.${finish}`)}
            isSelected={filters.finish === finish}
            onToggle={() =>
              onFiltersChange({
                ...filters,
                finish: filters.finish === finish ? EMPTY_CARD_FILTERS.finish : finish,
              })
            }
          />
        ))}
      {(hasPlayedCards || showsPlayed) && (
        <Button
          variant="ghost"
          aria-pressed={showsPlayed}
          aria-label={t("quickFilters.playedDescription")}
          className={cn(
            MOBILE_FILTER_CHIP_CLASS,
            showsPlayed ? MOBILE_FILTER_CHIP_ACTIVE_CLASS : MOBILE_FILTER_CHIP_IDLE_CLASS,
          )}
          onClick={() =>
            onFiltersChange({ ...filters, conditions: showsPlayed ? [] : [...PLAYED_CARD_CONDITIONS] })
          }
        >
          {t("quickFilters.played")}
        </Button>
      )}
      {pickers.map((picker) => {
        if (picker.options.length < MOBILE_QUICK_FILTER_PICKER_MIN_OPTIONS && picker.selected.length === 0) {
          return null;
        }
        const isActive = picker.selected.length > 0;
        const label =
          picker.selected.length === 0
            ? picker.title
            : picker.selected.length === 1
              ? (picker.options.find((option) => option.value === picker.selected[0])?.label ?? picker.selected[0])
              : t("quickFilters.pickerSelected", { label: picker.title, count: picker.selected.length });
        return (
          <DropdownMenu key={picker.key}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  aria-label={t("quickFilters.pickerLabel", { title: picker.title, label })}
                  className={cn(
                    MOBILE_FILTER_CHIP_CLASS,
                    isActive ? MOBILE_FILTER_CHIP_ACTIVE_CLASS : MOBILE_FILTER_CHIP_IDLE_CLASS,
                  )}
                />
              }
            >
              <span className="max-w-40 truncate">{label}</span>
              <IconChevronDown aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 w-64">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{picker.title}</DropdownMenuLabel>
              </DropdownMenuGroup>
              {picker.options.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option.value}
                  checked={picker.selected.includes(option.value)}
                  closeOnClick={false}
                  onCheckedChange={() => picker.onToggle(option.value)}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  <span className="shrink-0 text-xs text-foreground/70 tabular-nums">{option.count}</span>
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      })}
    </>
  );
}
