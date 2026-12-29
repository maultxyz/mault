import { DeferredSearchInput } from "@/components/deferred-search-input";
import { SET_COMPLETION_TOOLBAR_CLASS } from "@/lib/constants/set-completion";
import type { SetCompletionToolbarProps } from "@/lib/interfaces/set-completion";

export function SetCompletionToolbar({ search, searchLabel, onSearchChange, children }: SetCompletionToolbarProps) {
  return (
    <div className={SET_COMPLETION_TOOLBAR_CLASS}>
      <DeferredSearchInput
        value={search}
        onValueChange={onSearchChange}
        placeholder={searchLabel}
        ariaLabel={searchLabel}
        variant="responsive"
        isHotkeySearchTarget
        className="max-md:flex-none"
      />
      <div className="flex items-center gap-2 md:gap-1.5">{children}</div>
    </div>
  );
}
