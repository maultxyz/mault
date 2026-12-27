import { CommandItem, CommandList } from "@/components/ui/command";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettingsSearchEntries } from "@/hooks/use-settings-search-entries";
import type { SettingsSearchResultsProps } from "@/lib/interfaces/settings-search";
import { rankSettingsSearchEntries } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SettingsSearchResults({ scope, query, onSelect }: SettingsSearchResultsProps) {
  const { t } = useTranslation("settings");
  const { t: tCommon } = useTranslation("common");
  const { entries, isReady } = useSettingsSearchEntries(scope);
  const results = rankSettingsSearchEntries(entries, query);

  return (
    <>
      <p
        role="status"
        className={isReady && results.length === 0 ? "px-2.5 py-4 text-center text-sm text-foreground/70" : "sr-only"}
      >
        {!isReady
          ? tCommon("a11y.loadingResults")
          : results.length === 0
            ? t("mobileMenu.noResults", { query: query.trim() })
            : t("search.resultCount", { count: results.length })}
      </p>
      {!isReady && <Skeleton className="m-1 h-9" />}
      <CommandList>
        {results.map((entry) => (
          <CommandItem key={entry.key} value={entry.key} onSelect={() => onSelect(entry)}>
            <entry.icon aria-hidden className="size-4 text-foreground/70" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{entry.title}</span>
              {entry.context && (
                <span className="truncate text-xs text-foreground/70">{entry.context}</span>
              )}
            </span>
          </CommandItem>
        ))}
      </CommandList>
    </>
  );
}
