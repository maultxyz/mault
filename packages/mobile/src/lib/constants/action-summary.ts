import type { MarketplacePriceUpdateSummary } from "@magic-vault/shared";
import type { ToastOptions } from "@/lib/interfaces/ui";

export const ACTION_SUMMARY_TOAST_TONES: Record<
  MarketplacePriceUpdateSummary["tone"],
  NonNullable<ToastOptions["tone"]>
> = {
  success: "success",
  neutral: "default",
  error: "destructive",
};
