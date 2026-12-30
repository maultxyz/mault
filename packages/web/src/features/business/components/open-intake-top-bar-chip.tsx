import { Badge } from "@/components/ui/badge";
import { useOpenBuy } from "@/features/business/api/use-open-buy";
import { useCollections } from "@/features/collections/api/use-collections";
import { intakeLotPath } from "@/lib/constants/business";
import type { OpenIntakeTopBarChipProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { IconCoins } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function OpenIntakeTopBarChip({ isCompact = false }: OpenIntakeTopBarChipProps) {
  const { t } = useTranslation("business");
  const { activeCollection } = useCollections();
  const { openBuy, acceptingBuy } = useOpenBuy(activeCollection?.guid);
  const openIntake = openBuy ?? acceptingBuy;
  if (!openIntake) return null;
  const title = t("scannerBuy.chipTitle", { name: openIntake.customerName, count: openIntake.cardCount });
  return (
    <Badge
      className={cn("shrink-0", isCompact ? "h-7" : "max-w-64")}
      render={
        <Link
          to={intakeLotPath(openIntake.guid)}
          title={isCompact ? undefined : title}
          aria-label={isCompact ? title : undefined}
        />
      }
    >
      <IconCoins aria-hidden />
      <span className="truncate">{isCompact ? t("scannerBuy.topBar") : title}</span>
    </Badge>
  );
}
