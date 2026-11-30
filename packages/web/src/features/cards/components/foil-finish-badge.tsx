import { FOIL_GRADIENT_CLASS } from "@/lib/constants/ui";
import type { FoilFinishBadgeProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { IconSparkles } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function FoilFinishBadge({ foilType, className }: FoilFinishBadgeProps) {
  const { t } = useTranslation("cards");
  const label = foilType ?? t("foil");
  return (
    <span
      className={cn(
        "inline-flex rounded-full p-0.5 shadow-md",
        FOIL_GRADIENT_CLASS,
        className,
      )}
      title={label}
      role="img"
      aria-label={label}
    >
      <IconSparkles className="size-3 text-white" />
    </span>
  );
}
