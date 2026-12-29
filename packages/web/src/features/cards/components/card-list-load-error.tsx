import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import type { CardListLoadErrorProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function CardListLoadError({
  message,
  hasQuery,
  onClearQuery,
  onRetry,
}: CardListLoadErrorProps) {
  const { t } = useTranslation("cards");
  return (
    <LoadErrorCallout
      message={message}
      onRetry={onRetry}
      secondaryAction={
        hasQuery ? (
          <Button variant="outline" onClick={onClearQuery}>
            {t("cardToolbar.clearSearchAndFilters")}
          </Button>
        ) : undefined
      }
    />
  );
}
