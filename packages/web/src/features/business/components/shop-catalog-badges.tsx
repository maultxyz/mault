import { Badge } from "@/components/ui/badge";
import type { ShopCatalogRowProps } from "@/lib/interfaces/shop-catalogs";
import { useTranslation } from "react-i18next";

export function ShopCatalogBadges({ catalog }: ShopCatalogRowProps) {
  const { t } = useTranslation("business");
  return (
    <>
      <Badge variant={catalog.isPublic ? "info" : "outline"}>
        {catalog.isPublic ? t("shopCatalogs.publicBadge") : t("shopCatalogs.privateBadge")}
      </Badge>
      {catalog.isKiosk && <Badge variant="outline">{t("shopCatalogs.kioskBadge")}</Badge>}
    </>
  );
}
