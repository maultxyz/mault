import { DeferredSearchInput } from "@/components/deferred-search-input";
import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ListSearchInputProps } from "@/lib/interfaces/nav";

export function ListSearchInput({ value, onChange, placeholder, maxLength }: ListSearchInputProps) {
  const isMobile = useIsMobile();
  return (
    <DeferredSearchInput
      value={value}
      onValueChange={onChange}
      placeholder={placeholder}
      maxLength={maxLength}
      variant={isMobile ? "mobile" : "desktop"}
      className={isMobile ? undefined : "flex-none shrink-0"}
    />
  );
}
