import { picksPath } from "@/lib/constants/business";
import type { SaleChannelLabelProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function SaleChannelLabel({ channel, orderGuid }: SaleChannelLabelProps) {
  const { t } = useTranslation("business");
  const channelLabel = t(`sales.channels.${channel}`);
  if (!orderGuid) return <>{channelLabel}</>;
  return (
    <>
      {channel !== "pick" && `${channelLabel} · `}
      <Link
        to={picksPath(orderGuid)}
        className="rounded-sm max-md:underline max-md:underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {t("sales.channels.pick")}
      </Link>
    </>
  );
}
