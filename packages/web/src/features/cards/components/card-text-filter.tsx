import { Input } from "@/components/ui/input";
import { useDebouncedFilterInput } from "@/features/cards/api/use-debounced-filter-input";
import type { CardTextFilterProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function CardTextFilter({ label, value, onChange }: CardTextFilterProps) {
  const { t } = useTranslation("cards");
  const [text, setText] = useDebouncedFilterInput(value, onChange);
  return (
    <Input
      type="search"
      aria-label={t("cardFilters.textLabel", { name: label })}
      placeholder={t("cardFilters.textPlaceholder")}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
