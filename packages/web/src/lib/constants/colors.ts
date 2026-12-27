import type { CalloutVariant } from "@/lib/interfaces/callout";
import type { AnnouncementSeverity, SyncState } from "@magic-vault/shared";

export const SYNC_STATUS_COLORS: Record<SyncState["status"], string> = {
  idle: "var(--muted-foreground)",
  running: "oklch(0.623 0.214 259.815)",
  completed: "oklch(0.696 0.17 162.48)",
  failed: "oklch(0.637 0.237 25.331)",
  cancelled: "oklch(0.795 0.184 86.047)",
};

export const ALERT_SEVERITY_BANNER_CLASS: Record<AnnouncementSeverity, string> = {
  info: "border-info-border bg-info-muted text-info-foreground",
  warning: "border-warning-border bg-warning-muted text-warning-foreground",
  danger: "border-destructive-border bg-destructive-muted text-destructive",
};

export const ALERT_SEVERITY_ICON_CLASS: Record<AnnouncementSeverity, string> = {
  info: "text-info-foreground",
  warning: "text-warning-foreground",
  danger: "text-destructive",
};

export const ALERT_BANNER_ACTION_CLASS =
  "shrink-0 border-warning-border bg-transparent text-warning-foreground hover:bg-warning-border/40";

export const STATUS_PILL_ACTION_CLASS =
  "shrink-0 border-white/70 bg-transparent text-white shadow-none hover:bg-white/15 hover:text-white focus-visible:border-white focus-visible:ring-white dark:bg-transparent dark:hover:bg-white/15";

export const CALLOUT_VARIANT_CLASS: Record<CalloutVariant, string> = {
  neutral: "border-border bg-foreground/6 text-foreground/70",
  info: "border-info-border bg-info-muted text-info-foreground",
  success: "border-success-border bg-success-muted text-success-foreground",
  warning: "border-warning-border bg-warning-muted text-warning-foreground",
  error: "border-destructive-border bg-destructive-muted text-destructive",
};

export const CALLOUT_ICON_CLASS: Record<CalloutVariant, string> = {
  neutral: "text-foreground/70",
  info: "text-info-foreground",
  success: "text-success-foreground",
  warning: "text-warning-foreground",
  error: "text-destructive",
};

export const CARD_COLOR_ACTIVE_CLASS: Record<string, string> = {
  W: "bg-amber-100 text-amber-900 border-amber-400",
  U: "bg-blue-700 text-white border-blue-800",
  B: "bg-neutral-900 text-white border-neutral-700",
  R: "bg-red-700 text-white border-red-800",
  G: "bg-green-700 text-white border-green-800",
  C: "bg-gray-600 text-white border-gray-700",
};
