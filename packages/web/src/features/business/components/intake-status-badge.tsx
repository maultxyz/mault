import { Badge } from "@/components/ui/badge";
import { INTAKE_STATUS_ICONS, STATUS_BADGE_VARIANTS } from "@/lib/constants/business";
import type { IntakeStatusBadgeProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function IntakeStatusBadge({ status }: IntakeStatusBadgeProps) {
  const { t } = useTranslation("business");
  const StatusIcon = INTAKE_STATUS_ICONS[status];
  return (
    <Badge variant={STATUS_BADGE_VARIANTS[status]}>
      <StatusIcon aria-hidden />
      {t(`status.${status}`)}
    </Badge>
  );
}
