import type { ReactElement, ReactNode, Ref } from "react";
import type { AccessibilityValue, RefreshControlProps, StyleProp, TextInputInstance, TextProps, ViewStyle } from "react-native";
import type { CardReviewStatus, PlayingCard, ScanRegion, ValueChange } from "@magic-vault/shared";
import type { ICONS } from "@/lib/constants/icons";
import type { LiveCorners } from "@/lib/interfaces/scanner";
import type { SwipeRowAction } from "@/lib/interfaces/search";
import type { FontSize, StatusTone } from "@/lib/interfaces/theme";

export type IconName = keyof typeof ICONS;

export interface IconProps {
  name: IconName;
  size?: number;
  color: string;
}

export type TextTone = "default" | "secondary" | "primary" | StatusTone | "inverse";

export interface AppTextProps extends TextProps {
  size?: FontSize;
  tone?: TextTone;
  weight?: "regular" | "medium" | "semibold" | "bold";
  mono?: boolean;
  heading?: boolean;
}

export type ButtonVariant = "primary" | "secondary" | "destructive" | "ghost" | "apple";

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  iconOnly?: boolean;
  loading?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  secureTextEntry?: boolean;
  autoComplete?: "email" | "password" | "name" | "off" | "new-password";
  textContentType?: "emailAddress" | "password" | "newPassword" | "name" | "none";
  keyboardType?: "default" | "email-address" | "phone-pad" | "decimal-pad" | "number-pad" | "numeric" | "numbers-and-punctuation" | "url";
  editable?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoCorrect?: boolean;
  returnKeyType?: "next" | "done" | "go" | "search";
  onSubmitEditing?: () => void;
  multiline?: boolean;
  prefix?: string;
  maxLength?: number;
  inputRef?: Ref<TextInputInstance>;
  autoFocus?: boolean;
}

export interface NumberTextFieldProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  editable?: boolean;
}

export interface DecimalTextFieldProps {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  editable?: boolean;
  allowsNegative?: boolean;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
}

export interface SearchInputProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  accessibilityLabel: string;
  onClear?: () => void;
  clearAccessibilityLabel?: string;
  onSubmit?: () => void;
  keepsKeyboardOpenOnSubmit?: boolean;
}

export interface PopoverColorScopeProps {
  children: ReactNode;
}

export interface SurfaceProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}

export interface CalloutProps {
  tone?: StatusTone;
  title: string;
  description?: string;
  error?: unknown;
  action?: ReactNode;
}

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
  celebrates?: boolean;
}

export interface QueryErrorStateProps {
  title?: string;
  description?: string;
  error?: unknown;
  onRetry: () => void;
  isRetrying?: boolean;
}

export interface SkeletonProps {
  width?: number | `${number}%`;
  height: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export interface TitleIcon {
  name: IconName;
  accessibilityLabel: string;
}

export interface ListRowProps {
  title: string;
  titleNumberOfLines?: number;
  titleIcon?: TitleIcon;
  subtitle?: string;
  icon?: IconName;
  leading?: ReactNode;
  value?: string;
  valueAccessibilityLabel?: string;
  tone?: "default" | "destructive";
  right?: ReactNode;
  rightIsInteractive?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onLongPress?: () => void;
  longPressLabel?: string;
  disabled?: boolean;
  selected?: boolean;
  subtitleNumberOfLines?: number;
  swipeDestructiveAction?: SwipeRowAction;
  accessibilityHint?: string;
  checked?: boolean;
  actionLabel?: string;
  actionTone?: "primary" | "destructive";
}

export interface QuickAction {
  key: string;
  icon: IconName;
  label: string;
  isPrimary?: boolean;
  isDestructive?: boolean;
  onPress: () => void;
}

export interface QuickActionsProps {
  actions: QuickAction[];
}

export interface CheckboxIndicatorProps {
  checked: boolean;
  disabled?: boolean;
}

export interface ProgressBarProps {
  fraction: number;
  accessibilityValue?: AccessibilityValue;
}

export interface LayoutClass {
  width: number;
  height: number;
  isRegularWidth: boolean;
  showsSplitView: boolean;
  isLandscape: boolean;
}

export interface SplitViewProps {
  list: ReactNode;
  detail: ReactNode;
  listWidth?: number;
}

export interface ScreenProps {
  children: ReactNode;
  fullWidth?: boolean;
  scroll?: boolean;
  padded?: boolean;
  onRefresh?: () => unknown;
  edges?: ("top" | "bottom")[];
  header?: ReactNode;
  footer?: ReactNode;
  contentStartsWithList?: boolean;
}

export interface PageHeaderProps {
  title?: string;
  titleAccessory?: ReactNode;
  subtitle?: string | null;
  subtitleAccessory?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  tabs?: ReactNode;
  children?: ReactNode;
}

export interface HeaderActionsStore {
  getActions: () => ReactNode;
  setActions: (actions: ReactNode) => void;
  subscribe: (listener: () => void) => () => void;
}

export interface HeaderActionsSlotProps {
  store: HeaderActionsStore;
}

export interface NativeStackHeaderProps {
  title: string;
  actions: ReactNode;
}

export interface ListGroupProps {
  children: ReactNode;
}

export interface PillButtonProps {
  label: string;
  tone?: PillProps["tone"];
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "link";
  onPress: () => void;
}

export interface PillProps {
  label: string;
  tone?: StatusTone | "neutral" | "primary";
  icon?: IconName;
  floatsOverCardArt?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export interface SectionHeaderProps {
  title: string;
  action?: ReactNode;
  isCollapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export interface StatGroupProps {
  heading?: string;
  children: ReactNode;
}

export interface StatTileProps {
  label: string;
  value: string;
  exactValue?: string;
  hint?: string;
  secondaryHint?: string;
  dotColor?: string;
  icon?: IconName;
  onPress?: () => void;
  isCompact?: boolean;
}

export interface CardRowProps {
  name: string;
  subtitle: string;
  imageUrl: string | null;
  placeholderUrl?: string | null;
  isScanPhoto?: boolean;
  quantity?: number;
  price?: string | null;
  sellPrice?: string | null;
  foilPrice?: string | null;
  binNumber?: number;
  lowConfidence?: boolean;
  needsFinishChoice?: boolean;
  needsTokenBack?: boolean;
  checked?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onLongPress?: () => void;
  longPressLabel?: string;
}

export interface CardTileProps {
  name: string;
  caption: string;
  captionHighlight?: { text: string; tone: StatusTone; accessibilityText?: string } | null;
  extraCaptions?: readonly string[];
  imageUrl: string | null;
  placeholderUrl?: string | null;
  isFoil?: boolean;
  foilType?: string | null;
  listedMarketplaceNames?: readonly string[];
  isReadyToList?: boolean;
  quantity?: number;
  reviewStatus?: CardReviewStatus | null;
  reroutedLabel?: string | null;
  needsFinishChoice?: boolean;
  needsTokenBack?: boolean;
  isArtDimmed?: boolean;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onLongPress?: () => void;
}

export interface TabStripItem<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export interface TabStripProps<T extends string> {
  items: TabStripItem<T>[];
  value: T;
  onChange: (value: T) => void;
  inline?: boolean;
  itemGap?: number;
  accessibilityLabel?: string;
}

export interface HomeCollectionRowProps {
  name: string;
  isSelected?: boolean;
  isPrivate?: boolean;
  subtitle: string;
  value?: string | null;
  exactValue?: string | null;
  change?: ValueChange | null;
  changeAccessibilityLabel?: string | null;
  status?: string | null;
  shareLinksLabel?: string | null;
  previewImageUrls?: string[];
  isScanTarget: boolean;
  isLive?: boolean;
  checked?: boolean;
  onPress: () => void;
  onPressIn?: () => void;
  onLongPress?: () => void;
  longPressLabel?: string;
  swipeDestructiveAction?: SwipeRowAction;
}

export interface CardDetailsListProps {
  card: PlayingCard;
}

export interface DetailRowProps {
  label: string;
  value: string;
}

export interface CameraTextRowProps {
  label: string;
  accessibilityLabel?: string;
  emphasis?: "title" | "status" | "detail";
  dotColor?: string;
  icon?: IconName;
  onPress?: () => void;
}

export interface CameraChipProps {
  label: string;
  dotColor?: string;
  icon?: IconName;
  onPress?: () => void;
}

export interface CameraNoticeProps {
  tone: StatusTone;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export interface ShutterButtonProps {
  running: boolean;
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export interface OptionItem {
  value: string;
  label: string;
  titleIcon?: TitleIcon;
  description?: string;
  badge?: string;
}

export interface OptionSheetProps {
  visible: boolean;
  title: string;
  options: OptionItem[];
  selected: string[];
  onSelect: (value: string) => void;
  onClose: () => void;
  searchPlaceholder?: string;
  maxVisibleOptions?: number;
  emptyMessage?: string;
  description?: string;
  footer?: ReactNode;
}

export interface DayFieldProps {
  label: string;
  day: string;
  onChange: (day: string) => void;
  minimumDay?: string;
  maximumDay?: string;
}

export interface TimeFieldProps {
  label: string;
  time: string;
  onChange: (time: string) => void;
}

export interface SelectFieldProps {
  label?: string;
  value: string | null;
  placeholder: string;
  accessibilityLabel?: string;
  onPress: () => void;
  disabled?: boolean;
  error?: string | null;
}

export interface SwitchRowProps {
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  isListGroupRow?: boolean;
}

export interface SwitchControlProps {
  value: boolean;
}

export interface BottomActionBarProps {
  children: ReactNode;
  direction?: "row" | "column";
}

export interface KeyboardAvoidingScreenProps {
  children: ReactNode;
  backgroundColor?: string;
}

export interface PinnedActionsLayoutProps {
  children: ReactNode;
  actions?: ReactNode;
  actionsDirection?: "row" | "column";
  onScrollOffsetChange?: (offsetY: number) => void;
}

export interface SaveBarProps {
  visible: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  errorMessage?: string;
}

export interface InputProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  accessibilityLabel: string;
  keyboardType?: "default" | "numeric" | "decimal-pad" | "number-pad" | "numbers-and-punctuation";
  maxLength?: number;
  editable?: boolean;
  compact?: boolean;
  returnKeyType?: "done";
  onSubmitEditing?: () => void;
  onBlur?: () => void;
}

export interface ScanRegionOverlayProps {
  region: ScanRegion;
  frameAspect: number;
  strokeColor: string;
}

export interface DetectedOutlineProps {
  corners: LiveCorners | null;
  color: string;
}

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  accessibilityLabel: string;
  accessibilityValueText?: string;
  onValueChange: (value: number) => void;
}

export interface SliderNumberInputProps {
  value: number;
  min: number;
  max: number;
  decimals?: number;
  unit?: string;
  accessibilityLabel: string;
  disabled?: boolean;
  onCommit: (value: number) => void;
}

export type SliderFieldNumberInput = Partial<
  Pick<SliderNumberInputProps, "value" | "min" | "max" | "decimals" | "unit" | "onCommit">
> & { note?: string };

export interface SliderFieldProps extends SliderProps {
  label: string;
  description?: string;
  valueLabel: string;
  numberInput?: SliderFieldNumberInput;
  children?: ReactNode;
}

export interface StepperRowProps {
  value: number;
  min: number;
  max?: number;
  bigStep: number;
  smallStep: number;
  disabled?: boolean;
  valueLabel: string;
  onChange: (value: number) => void;
}

export interface IconBadgeProps {
  name: IconName;
  tone?: "neutral" | "primary" | "destructive" | "success" | "warning";
  size?: number;
}

export interface ListGroupItemProps {
  index: number;
  count: number;
  children: ReactNode;
}

export interface InitialBadgeProps {
  initials: string;
  tone?: "neutral" | "primary" | "solid";
  size?: number;
}

export interface IconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  variant?: "neutral" | "primary" | "plain" | "camera";
  size?: number;
  disabled?: boolean;
  selected?: boolean;
}

export type AppTopBarSheet = "alerts" | "organizations";

export interface AppTopBarProps {
  opensNotificationsFromWidgetLink?: boolean;
  showsMenuButton?: boolean;
}

export interface PickerCardProps {
  icon: IconName;
  label: string;
  value: string | null;
  placeholder: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export interface CollapsibleSectionProps {
  title: string;
  children: ReactNode;
  initiallyOpen?: boolean;
}

export interface ListSkeletonProps {
  rows?: number;
  leading?: "icon" | "thumbnail" | "none";
  hasSubtitle?: boolean;
  subtitleLines?: number;
  hasTrailing?: boolean;
}

export interface FormSkeletonProps {
  fields?: number;
}

export interface SectionSkeletonProps {
  hasDescription?: boolean;
  titleWidth?: number | `${number}%`;
  children?: ReactNode;
}

export interface SwitchRowSkeletonProps {
  hasDescription?: boolean;
}

export interface QrCodeProps {
  value: string;
  size: number;
  accessibilityLabel: string;
}

export interface SheetContentProps {
  title: string;
  description?: string | null;
  headerLeading?: ReactNode;
  headerAction?: ReactNode;
  footer?: ReactNode;
  scrollable?: boolean;
  maxHeightRatio?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement<RefreshControlProps>;
  children: ReactNode;
}

export interface SheetContentLayoutProps {
  topPadding: number;
  dragHandleHeight?: number;
  contentWidth?: number;
}

export interface SheetProps extends SheetContentProps {
  visible: boolean;
  onClose: () => void;
}

export interface ListLoadingFooterProps {
  accessibilityLabel?: string;
}

export interface BrandIconProps {
  size: number;
  color: string;
}

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  message: string;
  tone?: "default" | "success" | "destructive";
  action?: ToastAction;
  durationMs?: number;
  onExpire?: () => void;
  toastKey?: string;
  skipsWhileAnotherToastIsShown?: boolean;
}

export interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  dismissToast: () => void;
}

export interface ToastProviderProps {
  children: ReactNode;
}

export interface PullToRefreshControlProps extends Omit<RefreshControlProps, "refreshing" | "onRefresh"> {
  onRefresh: () => unknown;
}

export interface TextLineSkeletonProps {
  size?: FontSize;
  heading?: boolean;
  width: number | `${number}%`;
}

export interface SectionHeaderSkeletonProps {
  width?: number | `${number}%`;
}

export interface StatTileSkeletonProps {
  hasHint?: boolean;
  isCompact?: boolean;
}

export interface FoilGradientProps {
  borderRadius: number;
}

export interface FoilPillProps {
  foilType?: string | null;
  floatsOverCardArt?: boolean;
}
