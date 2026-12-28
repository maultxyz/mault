import { CARD_RIGHTS_NOTICES } from "@/lib/constants/card-rights";
import type { CardRightsNoticeProps } from "@/lib/interfaces/card-rights";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CardRightsNotice({ className }: CardRightsNoticeProps) {
  const { t } = useTranslation("common");
  return (
    <p className={cn("rounded-xl border bg-foreground/3 p-4 text-xs text-pretty text-foreground/75", className)}>
      <span lang="en">{CARD_RIGHTS_NOTICES}</span> {t("footer.cardRights")}
    </p>
  );
}
