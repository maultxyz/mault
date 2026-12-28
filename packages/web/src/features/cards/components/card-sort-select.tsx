import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CARD_THEN_SORT_NONE_VALUE as NO_SORT } from "@/lib/constants/cards";
import type { CardSortSelectProps } from "@/lib/interfaces/cards";
import {
  CARD_DUPLICATES_SORT_FIELD,
  cardSortKeyField,
  joinCardSortKeys,
  offersThenCardSort,
  primaryCardSortKey,
  thenCardSortKey,
} from "@magic-vault/shared";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

function sortDirection(key: string | null): "asc" | "desc" {
  return key?.endsWith("-desc") ? "desc" : "asc";
}

export function CardSortSelect({
  sortKey,
  onSortChange,
  sortableFields,
  defaultSortLabel,
}: CardSortSelectProps) {
  const { t } = useTranslation("cards");
  const sortLabelId = useId();
  const thenLabelId = useId();
  const primary = primaryCardSortKey(sortKey);
  const then = thenCardSortKey(sortKey);
  const primaryField = primary ? cardSortKeyField(primary) : NO_SORT;
  const thenField = then ? cardSortKeyField(then) : NO_SORT;
  const defaultLabel = defaultSortLabel ?? t("cardToolbar.scanOrder");
  const labelOf = (field: string) => sortableFields.find((option) => option.field === field)?.label ?? field;
  const thenOptions = sortableFields.filter(
    (option) => option.field !== primaryField && option.field !== CARD_DUPLICATES_SORT_FIELD,
  );
  const directionButton = (key: string, field: string, onFlip: (flipped: string) => void) => {
    const isDescending = sortDirection(key) === "desc";
    const label = isDescending ? t("cardToolbar.thenByDescending") : t("cardToolbar.thenByAscending");
    return (
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t("cardFilters.sortDirection", { name: labelOf(field), direction: label })}
        title={label}
        onClick={() => onFlip(`${field}-${isDescending ? "asc" : "desc"}`)}
      >
        {isDescending ? <IconArrowDown /> : <IconArrowUp />}
      </Button>
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span id={sortLabelId} className="text-xs font-medium text-foreground/70">
        {t("publicBrowse.sortLabel")}
      </span>
      <Select
        value={primaryField}
        onValueChange={(field) =>
          onSortChange(field === NO_SORT ? null : joinCardSortKeys(`${field}-${sortDirection(primary)}`, then))
        }
      >
        <SelectTrigger aria-labelledby={sortLabelId}>
          <SelectValue>{primaryField === NO_SORT ? defaultLabel : labelOf(primaryField)}</SelectValue>
        </SelectTrigger>
        <SelectContent align="end">
          <SelectItem value={NO_SORT}>{defaultLabel}</SelectItem>
          {sortableFields.map((field) => (
            <SelectItem key={field.field} value={field.field}>
              {field.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {primary && directionButton(primary, primaryField, (flipped) => onSortChange(joinCardSortKeys(flipped, then)))}
      {primary && offersThenCardSort(sortKey) && (
        <>
          <span id={thenLabelId} className="text-xs font-medium text-foreground/70">
            {t("cardFilters.thenBy")}
          </span>
          <Select
            value={thenField}
            onValueChange={(field) =>
              onSortChange(
                joinCardSortKeys(primary, field === NO_SORT ? null : `${field}-${sortDirection(then)}`),
              )
            }
          >
            <SelectTrigger aria-labelledby={thenLabelId}>
              <SelectValue>{thenField === NO_SORT ? t("cardToolbar.thenByNone") : labelOf(thenField)}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value={NO_SORT}>{t("cardToolbar.thenByNone")}</SelectItem>
              {thenOptions.map((field) => (
                <SelectItem key={field.field} value={field.field}>
                  {field.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {then && directionButton(then, thenField, (flipped) => onSortChange(joinCardSortKeys(primary, flipped)))}
        </>
      )}
    </div>
  );
}
