import { Input } from "@/components/ui/input";
import { CARD_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/timing";
import type { CardSearchInputProps } from "@/lib/interfaces/cards";
import { IconLoader2, IconSearch } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function CardSearchInput({ value, onChange, isLoading }: CardSearchInputProps) {
  const { t } = useTranslation("cards");
  const [draft, setDraft] = useState(value);
  const committedValueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (value === committedValueRef.current) return;
    committedValueRef.current = value;
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (draft === committedValueRef.current) return;
    const timeout = setTimeout(() => {
      committedValueRef.current = draft;
      onChangeRef.current(draft);
    }, CARD_LIST_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timeout);
  }, [draft]);

  const commitNow = () => {
    if (draft === committedValueRef.current) return;
    committedValueRef.current = draft;
    onChangeRef.current(draft);
  };

  const isBusy = isLoading || draft !== value;

  return (
    <div className="relative min-w-0 flex-1">
      {isBusy ? (
        <IconLoader2
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-foreground/70 motion-reduce:animate-none"
          aria-hidden
        />
      ) : (
        <IconSearch
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-foreground/70"
          aria-hidden
        />
      )}
      <span role="status" className="sr-only">
        {isLoading ? t("cardToolbar.loadingCards") : ""}
      </span>
      <Input
        type="search"
        aria-label={t("cardPicker.searchLabel")}
        placeholder={t("cardToolbar.searchPlaceholder")}
        data-hotkey-search
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitNow();
        }}
        className="pl-8"
      />
    </div>
  );
}
