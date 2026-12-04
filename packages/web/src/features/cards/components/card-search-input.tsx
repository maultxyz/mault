import { DeferredSearchInput } from "@/components/deferred-search-input";
import { CARD_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { CardSearchInputProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function CardSearchInput({ value, onChange, isLoading }: CardSearchInputProps) {
  const { t } = useTranslation("cards");
  return (
    <DeferredSearchInput
      value={value}
      onValueChange={onChange}
      isLoading={isLoading}
      delayMs={CARD_LIST_SEARCH_DEBOUNCE_MS}
      placeholder={t("cardToolbar.searchPlaceholder")}
      ariaLabel={t("cardPicker.searchLabel")}
      isHotkeySearchTarget
    />
  );
}
