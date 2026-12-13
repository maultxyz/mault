import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SalesChannelDot } from "@/features/business/components/sales-channel-dot";
import type { SalesChannelSelectProps } from "@/lib/interfaces/business";
import { isSalesChannel, SALES_CHANNEL_KEYS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SalesChannelSelect({ id, value, onChange, isInvalid, describedBy }: SalesChannelSelectProps) {
  const { t } = useTranslation("business");
  return (
    <Select
      value={value ?? ""}
      onValueChange={(next) => onChange(isSalesChannel(next) ? next : null)}
    >
      <SelectTrigger id={id} aria-invalid={isInvalid} aria-describedby={describedBy}>
        <SelectValue>
          {value ? (
            <span className="flex items-center gap-2">
              <SalesChannelDot channel={value} />
              {t(`salesChannels.names.${value}`)}
            </span>
          ) : (
            t("salesChannels.choose")
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {SALES_CHANNEL_KEYS.map((channel) => (
          <SelectItem key={channel} value={channel}>
            <span className="flex items-center gap-2">
              <SalesChannelDot channel={channel} />
              {t(`salesChannels.names.${channel}`)}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
