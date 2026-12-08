import {
  MOBILE_CARD_QUICK_ACTION_CLASS,
  MOBILE_CARD_QUICK_ACTION_ICON_CLASS,
} from "@/lib/constants/cards";
import type { MobileCardQuickActionsProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";

export function MobileCardQuickActions({ actions }: MobileCardQuickActionsProps) {
  return (
    <div className="flex items-start gap-2">
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          disabled={action.disabled}
          onClick={action.onSelect}
          className={MOBILE_CARD_QUICK_ACTION_CLASS}
        >
          <span
            aria-hidden
            className={cn(
              MOBILE_CARD_QUICK_ACTION_ICON_CLASS,
              action.destructive && "text-destructive",
            )}
          >
            {action.icon}
          </span>
          {action.label}
        </button>
      ))}
    </div>
  );
}
