import { getInitials } from "@magic-vault/shared";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MAX_WATCHER_STACK as MAX_STACK } from "@/lib/constants/limits";
import type { SessionViewer } from "@/lib/interfaces/collections";
import { useTranslation } from "react-i18next";

export function WatcherStack({ watchers }: { watchers: SessionViewer[] }) {
  const { t } = useTranslation("common");
  if (watchers.length === 0) return null;

  const visible = watchers.slice(0, MAX_STACK);
  const overflow = watchers.length - MAX_STACK;

  return (
    <Popover>
      <PopoverTrigger
        aria-label={t("a11y.watchersCount", { count: watchers.length })}
        className="flex items-center shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
      >
        {visible.map((w, i) => (
          <span
            key={w.userId}
            style={{ marginLeft: i === 0 ? 0 : -6, zIndex: MAX_STACK - i }}
            className="relative inline-flex items-center justify-center size-5 rounded-full bg-success-muted text-success-foreground ring-2 ring-background text-2xs font-semibold"
          >
            {getInitials(w.displayName)}
          </span>
        ))}
        {overflow > 0 && (
          <span
            style={{ marginLeft: -6, zIndex: 0 }}
            className="relative inline-flex items-center justify-center size-5 rounded-full bg-muted text-muted-foreground ring-2 ring-background text-2xs font-semibold"
          >
            +{overflow}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent aria-label={t("a11y.watching")} side="bottom" align="start" className="w-48 p-1.5">
        <p className="text-2xs font-medium text-muted-foreground px-1.5 pb-1.5">
          {t("a11y.watching")}
        </p>
        {watchers.map((w) => (
          <div key={w.userId} className="flex items-center gap-2 px-1.5 py-1 rounded-sm hover:bg-accent">
            <InitialsAvatar name={w.displayName} variant="watcher" size="sm" />
            <span className="text-xs">{w.displayName}</span>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}
