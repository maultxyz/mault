import { CardRightsNotice } from "@/components/card-rights-notice";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { PublicOrgProfileLinks } from "@/features/org-profile/components/public-org-profile-links";
import { PublicOrgProfileShareButton } from "@/features/org-profile/components/public-org-profile-share-button";
import { PublicOrgProfileShowcaseTile } from "@/features/org-profile/components/public-org-profile-showcase-tile";
import { PublicOrgProfileSocialLinks } from "@/features/org-profile/components/public-org-profile-social-links";
import { groupPublicProfileLinks } from "@/features/org-profile/lib/profile-link-groups";
import { PublicOrgProfileShopCatalogs } from "@/features/org-profile/components/public-org-profile-shop-catalogs";
import { PublicOrgProfileShowcaseSkeleton } from "@/features/org-profile/components/public-org-profile-skeleton";
import { publicCardsPageQueryOptions } from "@/features/public-cards/api/public-cards";
import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { ThemeToggle } from "@/components/theme-toggle";
import { ShopLogo } from "@/features/public-cards/components/shop-logo";
import { ShopPhoto } from "@/features/public-cards/components/shop-photo";
import { PublicCardDetailOverlay } from "@/features/public-cards/components/public-card-detail-overlay";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  ORG_PROFILE_PUBLIC_COLUMN_CLASS,
  ORG_PROFILE_PUBLIC_PAGE_CLASS,
  ORG_PROFILE_PUBLIC_SHOWCASE_CLASS,
  ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS,
  ORG_PROFILE_PUBLIC_SHOWCASE_PAGE,
} from "@/lib/constants/org-profile";
import { PUBLIC_CARD_PARAM } from "@/lib/constants/public-cards";
import type { PublicOrgProfileViewProps } from "@/lib/interfaces/org-profile";
import { applyPrimaryColorName } from "@/lib/primary-color";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PUBLIC_CARD_SORT,
  EMPTY_PUBLIC_CARD_FILTERS,
  ORG_PROFILE_SHOWCASE_CARDS_MAX,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

export function PublicOrgProfileView({ source, info }: PublicOrgProfileViewProps) {
  const { t } = useTranslation("org-profile");
  const showcaseHeadingId = useId();
  const [searchParams, setSearchParams] = useSearchParams();
  const openScanId = searchParams.get(PUBLIC_CARD_PARAM);
  const showcase = useQuery({
    ...publicCardsPageQueryOptions(source, {
      page: ORG_PROFILE_PUBLIC_SHOWCASE_PAGE,
      pageSize: ORG_PROFILE_SHOWCASE_CARDS_MAX,
      sort: DEFAULT_PUBLIC_CARD_SORT,
      search: "",
      gameKey: null,
      filters: EMPTY_PUBLIC_CARD_FILTERS,
    }),
    enabled: info.cardCount > 0,
  });
  const showcaseCards = showcase.data?.cards ?? [];
  const initial = info.displayName.trim().charAt(0).toUpperCase();
  const { socialLinks, buttonLinks } = groupPublicProfileLinks(info.links);

  useEffect(() => {
    applyPrimaryColorName(info.primaryColor);
    return () => applyPrimaryColorName(null);
  }, [info.primaryColor]);

  const openCard = (scanId: string) =>
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set(PUBLIC_CARD_PARAM, scanId);
        return next;
      },
      { replace: openScanId !== null },
    );
  const closeCard = () =>
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.delete(PUBLIC_CARD_PARAM);
      return next;
    });

  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className={ORG_PROFILE_PUBLIC_PAGE_CLASS}>
      <div className="flex justify-end gap-1.5 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-3">
        <PublicOrgProfileShareButton title={info.displayName} />
        <ThemeToggle variant="outline" size="icon" />
      </div>
      <div className={ORG_PROFILE_PUBLIC_COLUMN_CLASS}>
        <header className="flex flex-col items-center gap-4 text-center">
          <ShopLogo
            logos={info.shopLogos}
            className="h-24 w-auto max-w-64 shrink-0"
            fallback={
              <ShopPhoto
                src={info.shopPhotoUrl}
                className="size-28 shrink-0 rounded-full object-cover shadow-popover ring-4 ring-background"
                fallback={
                  <span
                    aria-hidden
                    className="flex size-28 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-4xl font-semibold text-primary-foreground shadow-popover ring-4 ring-background"
                  >
                    {initial}
                  </span>
                }
              />
            }
          />
          <div className="flex w-full min-w-0 flex-col gap-1">
            <h1 className="font-heading text-2xl font-bold tracking-tight text-balance break-words">
              {info.displayName}
            </h1>
            <p className="text-sm break-words text-foreground/70">@{info.handle}</p>
          </div>
          {info.bio && (
            <p className="max-w-md text-sm text-pretty break-words whitespace-pre-line">
              {info.bio}
            </p>
          )}
          {socialLinks.length > 0 && <PublicOrgProfileSocialLinks links={socialLinks} />}
        </header>
        {(info.shopCatalogs.length > 0 || buttonLinks.length > 0) && (
          <div className="flex flex-col gap-3">
            {info.shopCatalogs.length > 0 && (
              <PublicOrgProfileShopCatalogs catalogs={info.shopCatalogs} />
            )}
            {buttonLinks.length > 0 && <PublicOrgProfileLinks links={buttonLinks} />}
          </div>
        )}
      </div>
      {info.cardCount > 0 && (
        <section
          aria-labelledby={showcaseHeadingId}
          className={cn(ORG_PROFILE_PUBLIC_SHOWCASE_CLASS, "flex flex-col gap-4")}
        >
          <h2 id={showcaseHeadingId} className="text-center font-heading text-base font-semibold">
            {t("public.showcaseHeading")}
          </h2>
          {showcase.isError ? (
            <LoadErrorCallout
              message={t("public.showcaseLoadFailed")}
              onRetry={() => void showcase.refetch()}
            />
          ) : showcase.isPending ? (
            <SkeletonStatus>
              <PublicOrgProfileShowcaseSkeleton />
            </SkeletonStatus>
          ) : (
            <div className={ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS}>
              {showcaseCards.map((entry) => (
                <PublicOrgProfileShowcaseTile key={entry.scanId} entry={entry} onOpen={openCard} />
              ))}
            </div>
          )}
        </section>
      )}
      <PublicCardDetailOverlay
        source={source}
        scanId={openScanId}
        cards={showcaseCards}
        onOpenCard={openCard}
        onClose={closeCard}
      />
      <footer className="mt-auto flex flex-col items-center gap-4 px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {info.cardCount > 0 && <CardRightsNotice className="max-w-2xl text-center" />}
        <PoweredByMault />
      </footer>
    </main>
  );
}
