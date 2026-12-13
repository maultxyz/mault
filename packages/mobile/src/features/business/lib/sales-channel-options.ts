import { SALES_CHANNEL_KEYS } from "@magic-vault/shared";
import type { TFunction } from "i18next";
import type { OptionItem } from "@/lib/interfaces/ui";

export function salesChannelOptions(t: TFunction): OptionItem[] {
  return SALES_CHANNEL_KEYS.map((channel) => ({
    value: channel,
    label: t(`business.salesChannels.names.${channel}`),
  }));
}
