import { Button } from "@/components/ui/button";
import type { SecondAttemptActionsProps } from "@/lib/interfaces/scanner";
import { IconPlayerTrackNext, IconRefresh } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function SecondAttemptActions({
  onTryAgain,
  onSortAnyway,
  disabled = false,
  actionClassName,
}: SecondAttemptActionsProps) {
  const { t } = useTranslation("scanner");
  return (
    <>
      <Button variant="secondary" className={actionClassName} disabled={disabled} onClick={onTryAgain}>
        <IconRefresh />
        {t("secondAttempt.tryAgain")}
      </Button>
      <Button variant="outline" className={actionClassName} disabled={disabled} onClick={onSortAnyway}>
        <IconPlayerTrackNext />
        {t("secondAttempt.sortAnyway")}
      </Button>
    </>
  );
}
