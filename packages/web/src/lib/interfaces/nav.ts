import type { IconBadgeTone } from "@/lib/interfaces/icon-badge";
import type { DOMAttributes, ReactNode, Ref } from "react";
import type { THEME_OPTIONS } from "@/lib/constants/nav";
import type { PlanFeatureKey } from "@magic-vault/shared";

export interface NavSubItemDef {
  key: string;
  to: string;
  end?: boolean;
  activePaths?: string[];
  label: string;
  icon?: ReactNode;
  groupLabel?: string;
  badge?: boolean;
  onClick?: () => void;
}

export type NavSubItemProps = Omit<NavSubItemDef, "key">;

export interface NavItemDef {
  to: string;
  activePaths?: string[];
  icon: ReactNode;
  label: string;
  end?: boolean;
  badge?: boolean;
  disabled?: boolean;
  tooltip?: string;
  lockTag?: string;
  external?: boolean;
  subItems?: NavSubItemDef[];
}

export interface NavItemListProps {
  items: NavItemDef[];
  isExpanded: boolean;
}

export interface NavItemWithSubItemsProps extends NavItemDef {
  subItems: NavSubItemDef[];
}

export interface SectionTabItem {
  to: string;
  label: string;
}

export interface SectionTabsProps {
  label: string;
  items: SectionTabItem[];
  dataTour?: string;
}

export interface MobileNavTabProps {
  to: string;
  icon: ReactNode;
  label: string;
  active: boolean;
  badge?: boolean;
  lockTag?: string;
  disabled?: boolean;
}

export interface MobileNavTabIconProps {
  icon: ReactNode;
  dot?: boolean;
  active?: boolean;
}

export interface MobilePageHeaderProps {
  title: ReactNode;
  titleVisuallyHidden?: boolean;
  subtitle?: string;
  subtitleLeading?: ReactNode;
  backTo?: string;
  onBack?: () => void;
  backRowContent?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}


export interface MobileFilterChipProps {
  label: string;
  isSelected: boolean;
  onToggle: () => void;
}

export interface MobileIconBadgeProps {
  children: ReactNode;
  tone?: IconBadgeTone;
  className?: string;
}

export interface MobileSectionProps {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export interface MobileListRowProps {
  icon?: ReactNode;
  leading?: ReactNode;
  label: string;
  labelAccessory?: ReactNode;
  description?: string;
  details?: ReactNode;
  value?: ReactNode;
  trailing?: ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  destructive?: boolean;
  selected?: boolean;
  disabled?: boolean;
}

export interface PiHostState {
  piHost: boolean;
  piSorter: boolean;
  settled: boolean;
}

export interface AppVersionResponse {
  success: boolean;
  data: {
    version: string;
    piHost?: boolean;
    piSorter?: boolean;
    piController?: boolean;
    piLinked?: boolean;
    latestFirmwareVersion?: string | null;
    billingEnabled?: boolean;
    maxSorterModules?: number;
  };
}

export interface MobileSegmentedControlItem<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

export interface MobileSegmentedControlProps<T extends string> {
  items: MobileSegmentedControlItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

export interface ListSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  maxLength?: number;
}

export type DeferredSearchInputVariant = "desktop" | "mobile" | "responsive";

export interface SearchDraftOptions {
  value: string;
  onCommit: (value: string) => void;
  delayMs: number;
}

export interface ThemeToggleProps {
  variant?: "ghost" | "outline";
  size?: "icon" | "icon-lg";
}

export interface DeferredSearchInputProps {
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel?: string;
  delayMs?: number;
  isLoading?: boolean;
  maxLength?: number;
  variant?: DeferredSearchInputVariant;
  isHotkeySearchTarget?: boolean;
  onDraftChange?: (draft: string) => void;
  className?: string;
}

export type ThemeOption = (typeof THEME_OPTIONS)[number];

export interface PageHeaderProps {
  ref?: Ref<HTMLDivElement>;
  title: string;
  currentPage?: string;
  titleAccessory?: ReactNode;
  description?: string;
  backTo?: string;
  backLabel?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  children?: ReactNode;
  spansFullWidth?: boolean;
  maxWidthClassName?: "max-w-6xl" | "max-w-5xl" | "max-w-4xl" | "max-w-2xl";
}

export interface ViewTabsProps<T extends string> {
  items: MobileSegmentedControlItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  fill?: boolean;
  className?: string;
  dataTour?: string;
}

export type SubViewSwitchProps<T extends string> = Omit<ViewTabsProps<T>, "fill">;

export interface PageIntroProps {
  title: string;
  description?: string;
  isPageHeading?: boolean;
  className?: string;
}

export interface ResponsiveSegmentedProps<T extends string> {
  items: MobileSegmentedControlItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm" | "default";
  className?: string;
}

export interface PlanLockTagProps {
  label: string;
  className?: string;
}

export interface PlanGatedPath {
  pathPrefix: string;
  feature: PlanFeatureKey;
  readOnlyWhenCountKey?: "storageLocationCount";
}

export interface PlanLock {
  tag: string;
  isDisabled: boolean;
}

export interface PublicNavLink {
  key: string;
  to: string;
  external?: boolean;
  isHostedOnly?: boolean;
}

export type PublicNavEntry =
  | ({ kind: "link" } & PublicNavLink)
  | { kind: "group"; key: string; links: PublicNavLink[] };

export interface PublicNavLinksProps {
  onNavigate?: () => void;
}

export interface PublicNavLinkItemProps {
  link: PublicNavLink;
  baseClassName: string;
  onNavigate?: () => void;
}

export interface PublicNavMenuLinkProps {
  link: PublicNavLink;
  className: string;
}

export interface MobileSortMenuProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

export interface MobileSwipeRowAction {
  label: string;
  icon: ReactNode;
  destructive?: boolean;
  onClick: () => void;
}

export interface MobileSwipeRowActionsProps {
  actions: MobileSwipeRowAction[];
  disabled?: boolean;
  children: ReactNode;
}

export interface SwipeRowRevealPointerStart {
  pointerId: number;
  x: number;
  y: number;
  startOffset: number;
  axis: "x" | "y" | null;
}

export interface SwipeRowRevealState {
  offset: number;
  isOpen: boolean;
  isDragging: boolean;
  close: () => void;
  surfaceHandlers: Pick<
    DOMAttributes<HTMLElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture"
  >;
}

export interface ActiveIndicatorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ActiveIndicatorSlide {
  animation: Animation;
  from: ActiveIndicatorRect;
  to: ActiveIndicatorRect;
}

export interface ActiveIndicatorTracking {
  item: HTMLElement;
  rest: ActiveIndicatorRect;
  slide: ActiveIndicatorSlide | null;
}

export type ActiveIndicatorTarget = { selector: string } | { pseudoElement: string };
