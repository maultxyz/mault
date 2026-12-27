import { BrandIcon } from "@/components/brand-icon";
import { ShopLogo } from "@/features/public-cards/components/shop-logo";
import { ShopPhoto } from "@/features/public-cards/components/shop-photo";
import { PAGE_TITLE_CLASS } from "@/lib/constants/nav";
import type { PublicPageBrandProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { BRAND_ICON_TIGHT_ASPECT_RATIO, BRAND_ICON_TIGHT_VIEW_BOX } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function PublicPageBrand({
  title,
  shopLogos,
  shopPhotoUrl,
  cardCount,
  profileUrl,
}: PublicPageBrandProps) {
  const { t } = useTranslation("cards");
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <ShopLogo
        logos={shopLogos}
        className="h-9 w-auto max-w-24 shrink-0 md:max-w-40"
        fallback={
          <ShopPhoto
            src={shopPhotoUrl}
            className="h-10 w-14 shrink-0 rounded-lg object-cover ring-1 ring-border md:w-16"
            fallback={
              <BrandIcon
                viewBox={BRAND_ICON_TIGHT_VIEW_BOX}
                className="h-5 shrink-0"
                style={{ aspectRatio: BRAND_ICON_TIGHT_ASPECT_RATIO }}
              />
            }
          />
        }
      />
      <div className="flex min-w-0 flex-col">
        <h1 className={cn(PAGE_TITLE_CLASS, "leading-tight max-md:line-clamp-2 md:truncate")} title={title}>
          {title}
        </h1>
        <div className="flex min-w-0 items-center gap-2 text-xs">
          <p className="truncate text-foreground/70 tabular-nums">
            {t("publicBrowse.cardCount", { count: cardCount })}
          </p>
          {profileUrl && (
            <a
              href={profileUrl}
              className="inline-flex min-h-6 shrink-0 items-center rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t("publicBrowse.shopProfile")}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
