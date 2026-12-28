import { DONATE_URL } from "@magic-vault/shared";
import { AppProviders } from "@/app/providers";
import { AppHotkeys } from "@/components/app-hotkeys";
import { AppNav } from "@/components/app-nav";
import { AppTopBar } from "@/components/app-top-bar";
import { AppVersion } from "@/components/app-version";
import { AlertStack } from "@/components/alert-stack";
import { EnvBanner } from "@/components/env-banner";
import { SeasonalAccent, SeasonalGarlandStrip } from "@/components/seasonal-decor";
import { ImpersonationBanner } from "@/components/impersonation-banner";
import { PlanPreviewBanner } from "@/components/plan-preview-banner";
import { IntakeBanner } from "@/features/business/components/intake-banner";
import { FeatureHighlightsHost } from "@/features/feature-highlights/components/feature-highlights-host";
import { UnavailableTradeOffersHost } from "@/features/trade-offers/components/unavailable-trade-offers-host";
import { GlobalSearchCommand } from "@/features/search/components/global-search-command";
import { KeyboardShortcutsButton } from "@/components/keyboard-shortcuts-dialog";
import { MobileNav } from "@/components/mobile-nav";
import { MobileTopBar } from "@/components/mobile-top-bar";
import { PageTransition } from "@/components/page-transition";
import { PrivateMoveConfirmationHost } from "@/components/private-move-confirmation-host";
import { PlanBadge } from "@/components/plan-badge";
import { PiScanStatusBar } from "@/features/scanner/components/pi-scan-status-bar";
import { DesktopFeatureSync } from "@/features/scanner/components/desktop-feature-sync";
import { DesktopScannerPip } from "@/features/scanner/components/desktop-scanner-pip";
import { ScannerPip } from "@/features/scanner/components/scanner-pip";
import { FooterDivider, StatusFooter } from "@/components/status-footer";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  MOBILE_FRAMED_PANEL_CLASS,
  MOBILE_FRAMED_SHELL_CLASS,
  MOBILE_IMMERSIVE_PANEL_CLASS,
  MOBILE_IMMERSIVE_PATTERN,
  MOBILE_NAV_HIDDEN_PATTERN,
  MOBILE_NAV_SPACE_CLASS,
} from "@/lib/constants/nav";
import { GRADIENT_BURST_CLASS, SHELL_GRADIENT_CLASS } from "@/lib/constants/ui";
import { cn } from "@/lib/utils";
import { IconCoffee } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { UnmatchedExportCardsHost } from "@/components/unmatched-export-cards-host";
import { RouteAnnouncer } from "@/components/route-announcer";
import { RouteLoadingIndicator } from "@/components/route-loading-indicator";
import { SkipLink } from "@/components/skip-link";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";

export default function AppLayout() {
  const { t } = useTranslation("common");
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const hideMobileNav = MOBILE_NAV_HIDDEN_PATTERN.test(pathname);
  const isImmersive = MOBILE_IMMERSIVE_PATTERN.test(pathname);
  const isFramed = !hideMobileNav;

  return (
    <AppProviders>
      <SkipLink />
      <RouteAnnouncer />
      <RouteLoadingIndicator />
      <GlobalSearchCommand />
      <ServiceWorkerRegistration />
      <DesktopFeatureSync />
      <PrivateMoveConfirmationHost />
      <UnmatchedExportCardsHost />
      <UnavailableTradeOffersHost />
      {isMobile ? (
        <div
          className={cn(
            "relative isolate h-dvh w-dvw overflow-hidden flex flex-col pt-[env(safe-area-inset-top)]",
            isFramed ? "bg-sidebar" : "bg-background",
            !hideMobileNav && MOBILE_NAV_SPACE_CLASS,
            isFramed && MOBILE_FRAMED_SHELL_CLASS,
          )}
        >
          {isFramed && <div aria-hidden className={SHELL_GRADIENT_CLASS} />}
          <div aria-hidden className={GRADIENT_BURST_CLASS} />
          {isFramed && <MobileTopBar />}
          <ImpersonationBanner />

          <PlanPreviewBanner />
          <AlertStack />
          <PiScanStatusBar />
          <main
            id={MAIN_CONTENT_ID}
            tabIndex={-1}
            className={cn(
              "relative flex-1 min-h-0 overflow-hidden flex flex-col outline-none",
              isFramed && MOBILE_FRAMED_PANEL_CLASS,
              isImmersive && MOBILE_IMMERSIVE_PANEL_CLASS,
            )}
          >
            {isFramed && !isImmersive && <SeasonalGarlandStrip />}
            <PageTransition>
              <Outlet />
            </PageTransition>
          </main>
          {!hideMobileNav && <MobileNav />}
          <FeatureHighlightsHost />
        </div>
      ) : (
        <div className="h-dvh w-dvw overflow-hidden pb-6 flex flex-col bg-sidebar relative isolate text-foreground/70">
          <div aria-hidden className={SHELL_GRADIENT_CLASS} />
          <div aria-hidden className={GRADIENT_BURST_CLASS} />
          <AppTopBar />
          <div className="relative flex flex-row flex-1 min-h-0 overflow-hidden">
            <AppNav />
            <main
              id={MAIN_CONTENT_ID}
              tabIndex={-1}
              className="relative flex-1 min-w-0 overflow-hidden flex flex-col rounded-tl-card border-t border-l bg-background text-foreground outline-none"
            >
              <SeasonalGarlandStrip />
              <ImpersonationBanner />

              <PlanPreviewBanner />
              <AlertStack />
              <PiScanStatusBar />
              <IntakeBanner />
              <PageTransition>
                <Outlet />
              </PageTransition>
            </main>
          </div>
          <FeatureHighlightsHost />
          <ScannerPip />
          <DesktopScannerPip />
          <AppHotkeys />
          <footer className="absolute bottom-0 left-0 border-t px-4 h-6 flex items-center w-full gap-3 text-xs">
            <StatusFooter />
            <div className="ml-auto flex items-center gap-3 shrink-0">
              <KeyboardShortcutsButton />
              <FooterDivider />
              {IS_HOSTED_INSTANCE && <PlanBadge />}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <a
                      href={DONATE_URL}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={t("footer.donateAriaLabel")}
                    />
                  }
                  className="flex items-center gap-1 text-foreground/70 hover:text-foreground transition-colors"
                >
                  <IconCoffee size={14} />
                  {t("footer.donate")}
                </TooltipTrigger>
                <TooltipContent side="top">
                  {t("footer.donateAriaLabel")}
                </TooltipContent>
              </Tooltip>
              <FooterDivider />
              <div className="flex items-center gap-2">
                <SeasonalAccent className="size-3.5" />
                <AppVersion />
                <EnvBanner />
              </div>
            </div>
          </footer>
        </div>
      )}
    </AppProviders>
  );
}
