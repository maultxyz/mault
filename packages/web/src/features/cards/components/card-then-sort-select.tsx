import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CardThenSortSelectProps } from "@/lib/interfaces/cards";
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
import { CARD_THEN_SORT_NONE_VALUE as NO_THEN_SORT } from "@/lib/constants/cards";

export function CardThenSortSelect({
  sortKey,
  onSortChange,
  sortableFields,
}: CardThenSortSelectProps) {
  const { t } = useTranslation("cards");
  const labelId = useId();
  const primary = primaryCardSortKey(sortKey);
  if (!primary || !offersThenCardSort(sortKey)) return null;
  const then = thenCardSortKey(sortKey);
  const thenField = then ? cardSortKeyField(then) : NO_THEN_SORT;
  const isDescending = !!then && then.endsWith("-desc");
  const options = sortableFields.filter(
    (field) =>
      field.field !== cardSortKeyField(primary) && field.field !== CARD_DUPLICATES_SORT_FIELD,
  );

  return (
    <div className="flex flex-col gap-1">
      <span id={labelId} className="text-xs font-medium text-foreground/70 max-md:text-sm">
        {t("cardToolbar.thenBy")}
      </span>
      <div className="flex items-center gap-1.5">
        <Select
          value={thenField}
          onValueChange={(field) =>
            onSortChange(
              joinCardSortKeys(
                primary,
                field === NO_THEN_SORT ? null : `${field}-${isDescending ? "desc" : "asc"}`,
              ),
            )
          }
        >
          <SelectTrigger aria-labelledby={labelId} className="min-w-0 flex-1">
            <SelectValue>
              {thenField === NO_THEN_SORT
                ? t("cardToolbar.thenByNone")
                : (options.find((field) => field.field === thenField)?.label ?? thenField)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_THEN_SORT}>{t("cardToolbar.thenByNone")}</SelectItem>
            {options.map((field) => (
              <SelectItem key={field.field} value={field.field}>
                {field.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {then && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={
              isDescending ? t("cardToolbar.thenByDescending") : t("cardToolbar.thenByAscending")
            }
            title={isDescending ? t("cardToolbar.thenByDescending") : t("cardToolbar.thenByAscending")}
            onClick={() =>
              onSortChange(
                joinCardSortKeys(primary, `${thenField}-${isDescending ? "asc" : "desc"}`),
              )
            }
          >
            {isDescending ? <IconArrowDown /> : <IconArrowUp />}
          </Button>
        )}
      </div>
    </div>
  );
}
