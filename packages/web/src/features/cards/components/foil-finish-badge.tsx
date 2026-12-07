import { Badge } from "@/components/ui/badge";
import { FOIL_BADGE_CLASS } from "@/lib/constants/ui";
import type { FoilFinishBadgeProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconSparkles } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FoilFinishBadge({ foilType, className }: FoilFinishBadgeProps) {
  const { t } = useTranslation("cards");
  return (
    <Badge className={cn("max-w-full", FOIL_BADGE_CLASS, className)}>
      <IconSparkles data-icon="inline-start" aria-hidden />
      <span className="truncate">{foilType ?? t("foil")}</span>
    </Badge>
  );
}
