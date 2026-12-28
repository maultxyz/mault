import { Input } from "@/components/ui/input";
import { useSearchDraft } from "@/hooks/use-search-draft";
import {
  DEFERRED_SEARCH_INPUT_FIELD_CLASS,
  DEFERRED_SEARCH_INPUT_ICON_CLASS,
} from "@/lib/constants/nav";
import { SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { DeferredSearchInputProps } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";
import { IconLoader2, IconSearch } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function DeferredSearchInput({
  value,
  onValueChange,
  placeholder,
  ariaLabel,
  delayMs = SEARCH_DEBOUNCE_MS,
  isLoading = false,
  maxLength,
  variant = "desktop",
  isHotkeySearchTarget = false,
  onDraftChange,
  className,
}: DeferredSearchInputProps) {
  const { t } = useTranslation("common");
  const { draft, setDraft, commitNow, isPending } = useSearchDraft({
    value,
    onCommit: onValueChange,
    delayMs,
  });
  const iconClassName = cn(
    "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-foreground/70",
    DEFERRED_SEARCH_INPUT_ICON_CLASS[variant],
  );

  return (
    <div data-slot="search-input" className={cn("relative min-w-0 flex-1", className)}>
      {isPending || isLoading ? (
        <IconLoader2
          className={cn(iconClassName, "animate-spin motion-reduce:animate-none")}
          aria-hidden
        />
      ) : (
        <IconSearch className={iconClassName} aria-hidden />
      )}
      <span role="status" className="sr-only">
        {isLoading ? t("a11y.loadingResults") : ""}
      </span>
      <Input
        type="search"
        aria-label={ariaLabel ?? placeholder}
        placeholder={placeholder}
        maxLength={maxLength}
        data-hotkey-search={isHotkeySearchTarget || undefined}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          onDraftChange?.(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitNow();
        }}
        className={DEFERRED_SEARCH_INPUT_FIELD_CLASS[variant]}
      />
    </div>
  );
}
