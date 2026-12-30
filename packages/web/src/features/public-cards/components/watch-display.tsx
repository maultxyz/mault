import { CardRightsNotice } from "@/components/card-rights-notice";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { publicCardsInfoQueryOptions } from "@/features/public-cards/api/public-cards";
import { useWatchDisplayCards } from "@/features/public-cards/api/use-watch-display-cards";
import { PoweredByMault } from "@/features/public-cards/components/powered-by-mault";
import { PublicPageBrand } from "@/features/public-cards/components/public-page-brand";
import { WatchDisplayBrowseLink } from "@/features/public-cards/components/watch-display-browse-link";
import { WatchDisplayBrowseQr } from "@/features/public-cards/components/watch-display-browse-qr";
import { WatchDisplayCard } from "@/features/public-cards/components/watch-display-card";
import { WatchDisplayHero } from "@/features/public-cards/components/watch-display-hero";
import { WatchDisplaySkeleton } from "@/features/public-cards/components/watch-display-skeleton";
import { WatchDisplayWaiting } from "@/features/public-cards/components/watch-display-waiting";
import { useDocumentTitle } from "@/hooks/use-document-title";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { useScreenWakeLock } from "@/hooks/use-screen-wake-lock";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import {
  PUBLIC_CARDS_SOURCE_PATHS,
  PUBLIC_PAGE_TINT_CLASS,
  WATCH_DISPLAY_BOTTOM_CLASS,
  WATCH_DISPLAY_LABEL_CLASS,
  WATCH_DISPLAY_LAYOUT_CLASS,
  WATCH_DISPLAY_RECENT_FILL_CLASS,
  WATCH_DISPLAY_RECENT_GRID_CLASS,
  WATCH_DISPLAY_RECENT_SECTION_CLASS,
} from "@/lib/constants/public-cards";
import type { WatchDisplayProps } from "@/lib/interfaces/public-cards";
import { applyPrimaryColorName } from "@/lib/primary-color";
import { cn } from "@/lib/utils";
import { buildShareLinkUrl } from "@magic-vault/shared";
import { IconMaximize, IconWifiOff } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function WatchDisplay({
  token,
  collectionGuid,
  collectionName,
  browseShortUrl,
  session,
}: WatchDisplayProps) {
  const { t } = useTranslation("scanner");
  const recentHeadingId = useId();
  const source = useMemo(
    () => ({ basePath: PUBLIC_CARDS_SOURCE_PATHS.watch, linkParams: { token } }),
    [token],
  );
  const { data: info } = useQuery(publicCardsInfoQueryOptions(source));
  const { newestCard, recentCards, cardCount, isLoading } = useWatchDisplayCards(
    source,
    token,
    collectionGuid,
    session,
  );
  const { isFullscreen, canUseFullscreen, enterFullscreen } = useFullscreen();
  const browseUrl = buildShareLinkUrl(window.location.origin, {
    kind: "collection",
    subjectGuid: collectionGuid,
    token,
    shortUrl: browseShortUrl,
  });
  const showsPrices = info?.showsPrices ?? false;
  const reconnectingBadge = session.status === "error" && (
    <Badge variant="warning" className="h-7 px-2 text-xs">
      <IconWifiOff data-icon="inline-start" aria-hidden />
      <span className="max-sm:sr-only">{t("watchDisplay.reconnecting")}</span>
    </Badge>
  );
  useScreenWakeLock();
  useDocumentTitle(collectionName);

  useEffect(() => {
    applyPrimaryColorName(info?.primaryColor ?? null);
    return () => applyPrimaryColorName(null);
  }, [info?.primaryColor]);

  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className={cn(
        "watch-display flex min-h-dvh flex-col outline-none display-fit:h-dvh display-short:h-auto",
        PUBLIC_PAGE_TINT_CLASS,
      )}
    >
      <div className="flex flex-1 flex-col display-fit:min-h-0 display-short:h-dvh display-short:flex-none">
        {isFullscreen ? (
          <>
            <h1 className="sr-only">{collectionName}</h1>
            <span role="status" className="fixed top-3 right-3 z-10">
              {reconnectingBadge}
            </span>
          </>
        ) : (
          <header className="flex shrink-0 items-center gap-3 px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5">
            <PublicPageBrand
              title={collectionName}
              shopLogos={info?.shopLogos}
              shopPhotoUrl={info?.shopPhotoUrl ?? null}
              cardCount={cardCount || (info?.cardCount ?? 0)}
            />
            <span role="status" className="shrink-0">
              {reconnectingBadge}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <ThemeToggle variant="outline" size="icon" />
              {canUseFullscreen && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={t("watchDisplay.enterFullscreen")}
                  title={t("watchDisplay.enterFullscreen")}
                  onClick={enterFullscreen}
                >
                  <IconMaximize />
                </Button>
              )}
            </div>
          </header>
        )}
        <div
          className={cn(
            "flex flex-1 flex-col bg-background display-fit:min-h-0 display-fit:overflow-hidden",
            !isFullscreen && "rounded-t-card border-t",
          )}
        >
          {isLoading ? (
            <WatchDisplaySkeleton />
          ) : (
            <div className={WATCH_DISPLAY_LAYOUT_CLASS}>
              {newestCard ? (
                <WatchDisplayHero
                  key={newestCard.scanId}
                  entry={newestCard}
                  showsPrices={showsPrices}
                />
              ) : (
                <WatchDisplayWaiting />
              )}
              <p role="status" className="sr-only">
                {newestCard && t("watchDisplay.newestAnnouncement", { name: newestCard.card.name })}
              </p>
              <WatchDisplayBrowseQr browseUrl={browseUrl} />
              {recentCards.length > 0 && (
                <section
                  aria-labelledby={recentHeadingId}
                  className={cn(WATCH_DISPLAY_BOTTOM_CLASS, WATCH_DISPLAY_RECENT_SECTION_CLASS)}
                >
                  <h2 id={recentHeadingId} className={WATCH_DISPLAY_LABEL_CLASS}>
                    {t("watchDisplay.recent")}
                  </h2>
                  <div className={WATCH_DISPLAY_RECENT_FILL_CLASS}>
                    <ul className={WATCH_DISPLAY_RECENT_GRID_CLASS}>
                      {recentCards.map((entry) => (
                        <WatchDisplayCard key={entry.scanId} entry={entry} showsPrices={showsPrices} />
                      ))}
                    </ul>
                  </div>
                </section>
              )}
              <WatchDisplayBrowseLink browseUrl={browseUrl} />
            </div>
          )}
        </div>
      </div>
      <footer className="flex shrink-0 flex-col items-center gap-3 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] display-fit:gap-2 display-fit:py-2.5 display-wide:flex-row display-wide:gap-5">
        <PoweredByMault className="shrink-0 max-md:min-h-6" />
        <CardRightsNotice className="order-first min-w-0 display-wide:order-none display-wide:flex-1 display-fit:px-3 display-fit:py-2 display-fit:text-2xs" />
      </footer>
    </main>
  );
}
