import { useTabListKeyboard } from "@/hooks/use-tab-list-keyboard";
import type { MobileSegmentedControlProps } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";

export function MobileSegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
}: MobileSegmentedControlProps<T>) {
  const { onKeyDown, tabIndexFor } = useTabListKeyboard(
    items.map((item) => item.key),
    value,
    onChange,
  );
  return (
    <div
      role="tablist"
      aria-label={label}
      className="flex w-full gap-1 rounded-lg bg-foreground/6 p-1 dark:bg-foreground/8"
    >
      {items.map((item, index) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={tabIndexFor(index)}
            onKeyDown={onKeyDown}
            onClick={() => onChange(item.key)}
            className={cn(
              "flex h-9 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              active
                ? "bg-card font-semibold text-primary shadow-xs"
                : "text-foreground/70 active:bg-foreground/6",
            )}
          >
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
