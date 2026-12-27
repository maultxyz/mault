import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { buildShopCatalogUrl } from "@/features/business/api/shop-catalogs";
import { useShopCatalogs } from "@/features/business/api/use-shop-catalogs";
import { copyWithToast } from "@/lib/clipboard";
import { shopCatalogEditPath } from "@/lib/constants/business";
import type { ShopCatalogActionsProps } from "@/lib/interfaces/shop-catalogs";
import { IconCopy, IconDots, IconExternalLink } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function ShopCatalogActions({
  catalog,
  isLocked,
  isEditing = false,
  onShowLink,
  onDeleted,
}: ShopCatalogActionsProps) {
  const { t } = useTranslation("business");
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();
  const { remove } = useShopCatalogs();
  const [confirmsDelete, setConfirmsDelete] = useState(false);
  const url = buildShopCatalogUrl(catalog);
  const copyLabel = t("shopCatalogs.copyLinkNamed", { name: catalog.name });
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {url && (
        <>
          <Button
            variant="outline"
            nativeButton={false}
            aria-label={t("shopCatalogs.openNamed", { name: catalog.name })}
            render={<a href={url} target="_blank" rel="noreferrer" />}
          >
            <IconExternalLink />
            {t("shopCatalogs.open")}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={copyLabel}
            title={copyLabel}
            onClick={() =>
              void copyWithToast(url, tCommon("shareLink.copied"), tCommon("shareLink.copyFailed"))
            }
          >
            <IconCopy />
          </Button>
        </>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("shopCatalogs.actionsFor", { name: catalog.name })}
            >
              <IconDots />
            </Button>
          }
        />
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onShowLink(catalog)}>{t("shopCatalogs.showLink")}</DropdownMenuItem>
          {!isEditing && (
            <DropdownMenuItem disabled={isLocked} onClick={() => navigate(shopCatalogEditPath(catalog.guid))}>
              {t("shopCatalogs.edit")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmsDelete(true)}>
            {t("shopCatalogs.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteDialog
        open={confirmsDelete}
        onOpenChange={setConfirmsDelete}
        title={t("shopCatalogs.deleteConfirmTitle")}
        description={t("shopCatalogs.deleteConfirmDescription")}
        confirm={{ type: "simple" }}
        confirmLabel={t("shopCatalogs.delete")}
        onConfirm={() => {
          setConfirmsDelete(false);
          remove.mutate(catalog.guid, { onSuccess: onDeleted });
        }}
      />
    </div>
  );
}
