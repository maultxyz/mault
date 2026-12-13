import type { SalesChannelDotProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { SALES_CHANNEL_COLORS } from "@magic-vault/shared";

export function SalesChannelDot({ channel, className }: SalesChannelDotProps) {
  return (
    <span
      aria-hidden
      className={cn("inline-block size-2 shrink-0 rounded-full", className)}
      style={{ backgroundColor: SALES_CHANNEL_COLORS[channel ?? "notSet"] }}
    />
  );
}
