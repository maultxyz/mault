import { SettingsSearchResults } from "@/components/settings-search-results";
import { Command } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  DEFERRED_SEARCH_INPUT_FIELD_CLASS,
  DEFERRED_SEARCH_INPUT_ICON_CLASS,
} from "@/lib/constants/nav";
import type { SettingsSearchEntry, SettingsSearchProps } from "@/lib/interfaces/settings-search";
import { canSearchSettingsIn } from "@/lib/settings-search-entries";
import { cn } from "@/lib/utils";
import { IconSearch } from "@tabler/icons-react";
import { Command as CommandPrimitive } from "cmdk";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function SettingsSearch({ scope }: SettingsSearchProps) {
  const { t } = useTranslation("settings");
  const navigate = useNavigate();
  const isEnabled = useFeatureFlag("settingsSearch");
  const usesRegroupedSettings = useFeatureFlag("settingsRegroup");
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const isOpen = isFocused && query.trim() !== "";
  const resultsId = useId();
  const label = scope.page || scope.area === "sorter" ? t("search.thisPage") : t("mobileMenu.searchPlaceholder");

  if (!isEnabled || !canSearchSettingsIn(scope, usesRegroupedSettings)) return null;

  const openEntry = (entry: SettingsSearchEntry) => {
    setQuery("");
    navigate(entry.to, { state: { settingsSearchHeading: entry.heading } });
  };

  return (
    <Command
      shouldFilter={false}
      label={label}
      className="relative h-auto w-64 overflow-visible rounded-none bg-transparent p-0"
      onFocus={() => setIsFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setQuery("");
      }}
    >
      <IconSearch
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-foreground/70",
          DEFERRED_SEARCH_INPUT_ICON_CLASS.desktop,
        )}
      />
      <CommandPrimitive.Input asChild value={query} onValueChange={setQuery}>
        <Input
          type="search"
          role="combobox"
          aria-controls={resultsId}
          aria-label={label}
          aria-expanded={isOpen}
          placeholder={label}
          className={DEFERRED_SEARCH_INPUT_FIELD_CLASS.desktop}
        />
      </CommandPrimitive.Input>
      {isOpen && (
        <div
          id={resultsId}
          role="presentation"
          className="absolute top-full right-0 z-50 mt-1 w-96 max-w-[calc(100vw-2rem)] rounded-xl bg-popover p-1 text-popover-foreground shadow-popover ring-1 ring-border"
          onMouseDown={(event) => event.preventDefault()}
        >
          <SettingsSearchResults scope={scope} query={query} onSelect={openEntry} />
        </div>
      )}
    </Command>
  );
}
