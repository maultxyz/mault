import { Badge } from "@/components/ui/badge";
import type { CollectionGameBadgeProps } from "@/lib/interfaces/collections";
import { collectionGameLabel } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function CollectionGameBadge({ collection }: CollectionGameBadgeProps) {
  const { t } = useTranslation("collections");
  return (
    <Badge variant="outline" className="shrink-0 tabular-nums">
      {collectionGameLabel(collection, t("page.everyLanguage"))}
    </Badge>
  );
}
