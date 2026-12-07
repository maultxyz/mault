import { BrandBadge } from "@/components/brand-badge";
import { NotificationsButton } from "@/components/notifications-button";
import { ValidateMatchesPopover } from "@/components/validate-matches-popover";
import { MATCH_VALIDATIONS_ENABLED } from "@/lib/constants/match-validations";
import { UserMenu } from "@/features/account/components/user-menu";
import { FeatureHighlightsButton } from "@/features/feature-highlights/components/feature-highlights-button";
import { PresetMenu } from "@/features/bins/components/preset-menu";
import { CollectionMenu } from "@/features/collections/components/collection-menu";
import { StationAttentionButton } from "@/features/scanner/components/station-attention-button";
import { StationMenu } from "@/features/scanner/components/station-menu";
import { OrgSwitcher } from "@/features/companies/components/org-switcher";
import { useDesktopTitleBar } from "@/hooks/use-desktop-title-bar";
import { DESKTOP_TITLE_BAR_CLASS } from "@/lib/constants/ui";
import { SORTING_TARGET_HIDDEN_PATHS } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

export function AppTopBar() {
  const { t } = useTranslation("common");
  const isDesktopTitleBar = useDesktopTitleBar();
  const { pathname } = useLocation();
  const showsSortingTarget = !SORTING_TARGET_HIDDEN_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  return (
    <header
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-1 px-1.5",
        isDesktopTitleBar && DESKTOP_TITLE_BAR_CLASS,
      )}
    >
      <BrandBadge />
      <div className="ml-8.25 flex min-w-0 flex-1 items-center gap-1">
        <OrgSwitcher />
        <Separator orientation="vertical" className="mx-1 my-2.5" />
        <div
          role="group"
          aria-label={t("topBar.sortingSetup")}
          className="flex min-w-0 items-center gap-1"
        >
          <StationMenu />
          <StationAttentionButton />
          {showsSortingTarget && (
            <>
              <Separator orientation="vertical" className="mx-1 my-2.5" />
              <span className="hidden shrink-0 text-xs text-foreground/70 lg:inline">
                {t("topBar.sortingInto")}
              </span>
              <CollectionMenu />
              <PresetMenu />
            </>
          )}
        </div>
      </div>
      {MATCH_VALIDATIONS_ENABLED && (
        <div className="ml-auto flex shrink-0 items-center pr-1">
          <ValidateMatchesPopover />
        </div>
      )}
      <div className="flex shrink-0 items-center gap-0.5 **:data-[slot=button]:hover:bg-sidebar-accent **:data-[slot=button]:aria-expanded:bg-sidebar-accent">
        <FeatureHighlightsButton />
        <NotificationsButton />
        <UserMenu />
      </div>
    </header>
  );
}
