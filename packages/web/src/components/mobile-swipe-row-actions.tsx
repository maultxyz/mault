import { useSwipeRowReveal } from "@/hooks/use-swipe-row-reveal";
import { MOBILE_SWIPE_ACTION_WIDTH_PX } from "@/lib/constants/nav";
import type { MobileSwipeRowActionsProps } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";

export function MobileSwipeRowActions({ actions, disabled = false, children }: MobileSwipeRowActionsProps) {
  const actionsWidthPx = actions.length * MOBILE_SWIPE_ACTION_WIDTH_PX;
  const swipe = useSwipeRowReveal(actionsWidthPx);
  if (disabled || actions.length === 0) return <>{children}</>;

  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-y-0 right-0 flex" style={{ width: actionsWidthPx }} inert={!swipe.isOpen}>
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => {
              swipe.close();
              action.onClick();
            }}
            className={cn(
              "flex h-full flex-col items-center justify-center gap-1 px-1 text-center text-2xs font-semibold",
              action.destructive ? "bg-destructive text-destructive-foreground" : "bg-foreground/6 text-foreground",
            )}
            style={{ width: MOBILE_SWIPE_ACTION_WIDTH_PX }}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "relative touch-pan-y bg-card",
          !swipe.isDragging && "transition-transform duration-200 motion-reduce:transition-none",
        )}
        style={{ transform: `translateX(${swipe.offset}px)` }}
        {...swipe.surfaceHandlers}
      >
        {children}
      </div>
    </div>
  );
}
