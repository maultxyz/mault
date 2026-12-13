import { openGlobalSearch } from "@/lib/global-search-store";
import { CATALOG_CARD_SEARCH_BUTTON_CLASS } from "@/lib/constants/search";
import type { CatalogCardSearchButtonProps } from "@/lib/interfaces/search";
import { IconSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CatalogCardSearchButton({ query }: CatalogCardSearchButtonProps) {
  const { t } = useTranslation("search");
  const trimmedQuery = query.trim();
  return (
    <button type="button" onClick={() => openGlobalSearch(trimmedQuery)} className={CATALOG_CARD_SEARCH_BUTTON_CLASS}>
      <IconSearch aria-hidden className="size-4 shrink-0 text-foreground/70" />
      {trimmedQuery ? (
        <>
          <span className="sr-only">{t("placeholder")}: </span>
          <span className="truncate text-foreground">{trimmedQuery}</span>
        </>
      ) : (
        <span className="truncate text-foreground/70">{t("placeholder")}</span>
      )}
    </button>
  );
}
