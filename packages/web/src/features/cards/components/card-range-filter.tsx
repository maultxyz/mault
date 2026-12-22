import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useDebouncedFilterInput } from "@/features/cards/api/use-debounced-filter-input";
import type { CardRangeFilterProps } from "@/lib/interfaces/cards";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function CardRangeFilter({ label, inputType, min, max, onChange }: CardRangeFilterProps) {
  const { t } = useTranslation("cards");
  const minId = useId();
  const maxId = useId();
  const toBound = (text: string) => (text.trim() === "" ? null : text.trim());
  const [minText, setMinText] = useDebouncedFilterInput(min ?? "", (next) =>
    onChange({ min: toBound(next), max: toBound(maxText) }),
  );
  const [maxText, setMaxText] = useDebouncedFilterInput(max ?? "", (next) =>
    onChange({ min: toBound(minText), max: toBound(next) }),
  );
  const isDate = inputType === "date";

  return (
    <fieldset className="grid min-w-0 grid-cols-2 gap-1.5">
      <legend className="sr-only">{label}</legend>
      <Field className="min-w-0">
        <FieldLabel htmlFor={minId}>{isDate ? t("cardFilters.range.from") : t("cardFilters.range.min")}</FieldLabel>
        <Input
          id={minId}
          type={inputType}
          inputMode={isDate ? undefined : "decimal"}
          value={minText}
          onChange={(event) => setMinText(event.target.value)}
        />
      </Field>
      <Field className="min-w-0">
        <FieldLabel htmlFor={maxId}>{isDate ? t("cardFilters.range.to") : t("cardFilters.range.max")}</FieldLabel>
        <Input
          id={maxId}
          type={inputType}
          inputMode={isDate ? undefined : "decimal"}
          value={maxText}
          onChange={(event) => setMaxText(event.target.value)}
        />
      </Field>
    </fieldset>
  );
}
