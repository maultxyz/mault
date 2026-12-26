import { useTabListKeyboard } from "@/hooks/use-tab-list-keyboard";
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
              "relative -mb-px flex h-7 max-md:h-11 min-w-0 max-md:shrink-0 items-center justify-center gap-1.5 border-b-2 px-0.5 text-control font-medium whitespace-nowrap transition-colors rounded-t-sm outline-none focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              fill && "flex-1",
              active
                ? "border-transparent text-foreground"
                : "border-transparent text-foreground/70 hover:border-border hover:text-foreground",
            )}
          >
            {active && (
              <span
                aria-hidden
                data-slot="tab-indicator"
                className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left bg-primary"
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
