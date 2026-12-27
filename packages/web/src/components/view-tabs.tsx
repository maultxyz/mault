import { useTabListKeyboard } from "@/hooks/use-tab-list-keyboard";
import {
  TAB_ACTIVE_CLASS,
  TAB_CLASS,
  TAB_INACTIVE_CLASS,
  TAB_INDICATOR_CLASS,
} from "@/lib/constants/nav";
import type { ViewTabsProps } from "@/lib/interfaces/nav";
import { slideActiveIndicatorFromPreviousItem } from "@/lib/slide-active-indicator";
import { cn } from "@/lib/utils";

function slideTabIndicator(tab: HTMLButtonElement | null) {
  const tabList = tab?.parentElement;
  if (!tab || !tabList) return;
  slideActiveIndicatorFromPreviousItem(tabList, tab, { selector: "[data-slot=tab-indicator]" });
}

export function ViewTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  fill = false,
  className,
  dataTour,
}: ViewTabsProps<T>) {
  const { onKeyDown, tabIndexFor } = useTabListKeyboard(
    items.map((item) => item.key),
    value,
    onChange,
  );

  return (
    <div
      role="tablist"
      aria-label={label}
      data-tour={dataTour}
      className={cn("relative flex items-end gap-4 border-b max-md:gap-6", className)}
    >
      {items.map((item, index) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            ref={active ? slideTabIndicator : undefined}
            tabIndex={tabIndexFor(index)}
            onKeyDown={onKeyDown}
            onClick={() => onChange(item.key)}
            className={cn(
              TAB_CLASS,
              fill && "flex-1",
              active ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS,
            )}
          >
            {active && (
              <span
                aria-hidden
                data-slot="tab-indicator"
                className={TAB_INDICATOR_CLASS}
              />
            )}
            <span className="truncate">{item.label}</span>
            {!!item.badge && (
              <span className="min-w-4 rounded-sm bg-destructive-strong px-1 text-2xs leading-4 font-semibold text-white tabular-nums">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
