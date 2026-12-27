import { EmptyState } from "@/components/empty-state";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettingsSearchEntries } from "@/hooks/use-settings-search-entries";
import {
  MOBILE_ICON_TILE_CLASS,
  MOBILE_LIST_CLASS,
  MOBILE_LIST_ROW_CLASS,
} from "@/lib/constants/nav";
import { SETTINGS_MENU_SEARCH_SCOPE } from "@/lib/constants/settings-search";
import type { MobileSettingsSearchResultsProps } from "@/lib/interfaces/settings-search";
import { rankSettingsSearchEntries } from "@magic-vault/shared";
import { IconChevronRight, IconSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function MobileSettingsSearchResults({ query }: MobileSettingsSearchResultsProps) {
  const { t } = useTranslation("settings");
  const { entries, isReady } = useSettingsSearchEntries(SETTINGS_MENU_SEARCH_SCOPE);
  const results = rankSettingsSearchEntries(entries, query);

  if (!isReady) {
    return (
      <SkeletonStatus>
        <Skeleton className="h-40 w-full rounded-card" />
      </SkeletonStatus>
    );
  }

  return (
    <>
      <div role="status">
        {results.length === 0 ? (
          <EmptyState icon={IconSearch} title={t("mobileMenu.noResults", { query: query.trim() })} />
        ) : (
          <span className="sr-only">{t("search.resultCount", { count: results.length })}</span>
        )}
      </div>
      {results.length > 0 && (
        <div className={MOBILE_LIST_CLASS}>
          {results.map((entry) => (
            <Link
              key={entry.key}
              to={entry.to}
              state={{ settingsSearchHeading: entry.heading }}
              className={MOBILE_LIST_ROW_CLASS}
            >
              <span className={MOBILE_ICON_TILE_CLASS}>
                <entry.icon className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{entry.title}</span>
                {entry.context && (
                  <span className="truncate text-xs text-foreground/70">{entry.context}</span>
                )}
              </span>
              <IconChevronRight className="size-4 shrink-0 text-foreground/70" />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
