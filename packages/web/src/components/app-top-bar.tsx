import { AppTopBarBrand } from "@/components/app-top-bar-brand";
import { NotificationsButton } from "@/components/notifications-button";
import { ValidateMatchesPopover } from "@/components/validate-matches-popover";
import { useMatchValidationsEnabled } from "@/features/match-validations/api/use-match-validations-enabled";
import { UserMenu } from "@/features/account/components/user-menu";
import { FeatureHighlightsButton } from "@/features/feature-highlights/components/feature-highlights-button";
import { PresetMenu } from "@/features/bins/components/preset-menu";
import { OpenIntakeTopBarChip } from "@/features/business/components/open-intake-top-bar-chip";
import { CollectionMenu } from "@/features/collections/components/collection-menu";
import { CollectionSessionButton } from "@/features/collections/components/collection-session-button";
import { StationAttentionButton } from "@/features/scanner/components/station-attention-button";
import { StationMenu } from "@/features/scanner/components/station-menu";
import { StationQuickSwitch } from "@/features/scanner/components/station-quick-switch";
import { OrgSwitcher } from "@/features/companies/components/org-switcher";
import { useDesktopTitleBar } from "@/hooks/use-desktop-title-bar";
import { DESKTOP_TITLE_BAR_CLASS } from "@/lib/constants/ui";
import { cn } from "@/lib/utils";

function BreadcrumbSeparator() {
  return (
    <span aria-hidden className="shrink-0 text-foreground/30">
      /
    </span>
  );
}

export function AppTopBar() {
  const isDesktopTitleBar = useDesktopTitleBar();
  const showsMatchValidations = useMatchValidationsEnabled();
  return (
    <header
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-1 px-1.5",
        isDesktopTitleBar && DESKTOP_TITLE_BAR_CLASS,
      )}
    >
      <AppTopBarBrand />
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <OrgSwitcher />
        <BreadcrumbSeparator />
        <StationMenu />
        <StationQuickSwitch />
        <StationAttentionButton />
        <BreadcrumbSeparator />
        <CollectionMenu />
        <CollectionSessionButton />
        <OpenIntakeTopBarChip />
        <BreadcrumbSeparator />
        <PresetMenu />
      </div>
      {showsMatchValidations && (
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
