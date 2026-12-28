import { CardRightsNotice } from "@/components/card-rights-notice";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { PublicEvents } from "@/features/org-events/components/public-events";
import { PublicOrgProfileContact } from "@/features/org-profile/components/public-org-profile-contact";
import { PublicOrgProfileLinks } from "@/features/org-profile/components/public-org-profile-links";
import { PublicOrgProfileLogo } from "@/features/org-profile/components/public-org-profile-logo";
import { PublicOrgProfileShareButton } from "@/features/org-profile/components/public-org-profile-share-button";
import { PublicOrgProfileShowcaseTile } from "@/features/org-profile/components/public-org-profile-showcase-tile";
import { PublicOrgProfileSocialLinks } from "@/features/org-profile/components/public-org-profile-social-links";
import { usePinnedProfileIdentity } from "@/features/org-profile/lib/use-pinned-profile-identity";
import { groupPublicProfileLinks } from "@/features/org-profile/lib/profile-link-groups";
import { showcaseGridClass } from "@/features/org-profile/lib/showcase-columns";
import { PublicOrgProfileShopCatalogs } from "@/features/org-profile/components/public-org-profile-shop-catalogs";
import { PublicOrgProfileShowcaseSkeleton } from "@/features/org-profile/components/public-org-profile-skeleton";
import { publicCardsPageQueryOptions } from "@/features/public-cards/api/public-cards";
import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { ThemeToggle } from "@/components/theme-toggle";
import { PublicCardDetailOverlay } from "@/features/public-cards/components/public-card-detail-overlay";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  ORG_PROFILE_PUBLIC_BAR_CLASS,
  ORG_PROFILE_PUBLIC_COLUMN_CLASS,
  ORG_PROFILE_PUBLIC_HEADING_CLASS,
  ORG_PROFILE_PUBLIC_INTRO_CLASS,
  ORG_PROFILE_PUBLIC_INTRO_WITH_ACTIONS_CLASS,
  ORG_PROFILE_PUBLIC_LAYOUT_CLASS,
  ORG_PROFILE_PUBLIC_NAME_CLASS,
  ORG_PROFILE_PUBLIC_PAGE_CLASS,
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
  const identity = usePinnedProfileIdentity();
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
  const events = info.events ?? [];
  const hasMainContent = info.cardCount > 0 || events.length > 0;
  const { socialLinks, buttonLinks } = groupPublicProfileLinks(info.links);
  const hasActions = info.shopCatalogs.length > 0 || buttonLinks.length > 0;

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
      <div ref={identity.barRef} className={ORG_PROFILE_PUBLIC_BAR_CLASS}>
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 lg:px-6">
          <div ref={identity.slotRef} className="h-9 min-w-0 flex-1" />
          <div className="flex shrink-0 gap-1.5">
            <PublicOrgProfileShareButton title={info.displayName} />
            <ThemeToggle variant="outline" size="icon" />
          </div>
        </div>
        <div className="pointer-events-none absolute top-0 left-0">
          <div ref={identity.logoRef} className="absolute top-0 left-0 w-max origin-top-left">
            <PublicOrgProfileLogo info={info} />
          </div>
          <h1
            ref={identity.nameRef}
            className={cn(
              "absolute top-0 left-0 origin-top-left text-center",
              hasMainContent && "md:text-left",
              ORG_PROFILE_PUBLIC_NAME_CLASS,
            )}
          >
            {info.displayName}
          </h1>
        </div>
      </div>
      <div className={hasMainContent ? ORG_PROFILE_PUBLIC_LAYOUT_CLASS : ORG_PROFILE_PUBLIC_COLUMN_CLASS}>
        <div
          className={cn(
            ORG_PROFILE_PUBLIC_INTRO_CLASS,
            hasMainContent && hasActions && ORG_PROFILE_PUBLIC_INTRO_WITH_ACTIONS_CLASS,
          )}
        >
          <div className="flex min-w-0 flex-col">
            <div
              aria-hidden
              className={cn(
                "invisible flex flex-col items-center gap-5 text-center",
                hasMainContent && "md:items-start md:text-left",
              )}
            >
              <div ref={identity.logoSpaceRef} className="w-max">
                <PublicOrgProfileLogo info={info} />
              </div>
              <div ref={identity.nameSpaceRef} className={cn("w-full", ORG_PROFILE_PUBLIC_NAME_CLASS)}>
                {info.displayName}
              </div>
            </div>
            <div
              className={cn(
                "flex flex-col items-center gap-5 text-center",
                hasMainContent && "md:items-start md:text-left",
              )}
            >
              <p className="max-w-full pt-1 text-sm break-words text-foreground/70">@{info.handle}</p>
              {info.bio && (
                <p className="max-w-[60ch] text-base text-pretty break-words whitespace-pre-line">
                  {info.bio}
                </p>
              )}
              {info.contact && (
                <PublicOrgProfileContact
                  contact={info.contact}
                  className={hasMainContent ? "md:justify-start" : undefined}
                />
              )}
              {socialLinks.length > 0 && (
                <PublicOrgProfileSocialLinks
                  links={socialLinks}
                  className={hasMainContent ? "md:justify-start" : undefined}
                />
              )}
            </div>
          </div>
          {hasActions && (
            <div className="flex min-w-0 flex-col gap-6">
              {info.shopCatalogs.length > 0 && (
                <PublicOrgProfileShopCatalogs catalogs={info.shopCatalogs} />
              )}
              {buttonLinks.length > 0 && <PublicOrgProfileLinks links={buttonLinks} />}
            </div>
          )}
        </div>
        {hasMainContent && (
          <div className="flex min-w-0 flex-col gap-12 md:gap-16">
            {info.cardCount > 0 && (
              <section aria-labelledby={showcaseHeadingId} className="flex flex-col gap-4">
                <h2 id={showcaseHeadingId} className={ORG_PROFILE_PUBLIC_HEADING_CLASS}>
                  {t("public.showcaseHeading")}
                </h2>
                {showcase.isError ? (
                  <LoadErrorCallout
                    message={t("public.showcaseLoadFailed")}
                    onRetry={() => void showcase.refetch()}
                  />
                ) : showcase.isPending ? (
                  <SkeletonStatus>
                    <PublicOrgProfileShowcaseSkeleton cardCount={info.cardCount} />
                  </SkeletonStatus>
                ) : (
                  <div className={showcaseGridClass(showcaseCards.length)}>
                    {showcaseCards.map((entry) => (
                      <PublicOrgProfileShowcaseTile
                        key={entry.scanId}
                        entry={entry}
                        onOpen={openCard}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}
            {events.length > 0 && <PublicEvents events={events} />}
          </div>
        )}
      </div>
      <PublicCardDetailOverlay
        source={source}
        scanId={openScanId}
        cards={showcaseCards}
        onOpenCard={openCard}
        onClose={closeCard}
      />
      <footer className="mx-auto mt-auto flex w-full max-w-6xl flex-col items-center gap-5 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:px-6">
        {info.cardCount > 0 && <CardRightsNotice className="w-full text-center" />}
        <PoweredByMault />
      </footer>
    </main>
  );
}
