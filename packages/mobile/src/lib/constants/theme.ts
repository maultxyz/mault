import type { ThemeColors } from "@/lib/interfaces/theme";

export const LIGHT_COLORS: ThemeColors = {
  background: "#ffffff",
  shell: "#eceef2",
  shellAccent: "#dfe2e8",
  tonal: "#eff0f3",
  tonalPressed: "#e3e5ea",
  foreground: "#1f2430",
  foregroundSecondary: "rgba(31, 36, 48, 0.7)",
  card: "#ffffff",
  popover: "#ffffff",
  muted: "#f3f4f6",
  loadingLogo: "#d3d7de",
  mutedForeground: "#5c6573",
  border: "#e4e6ea",
  primary: "#6366f1",
  primaryForeground: "#ffffff",
  primaryText: "#4943cc",
  primaryMuted: "rgba(99, 102, 241, 0.1)",
  primarySelected: "rgba(99, 102, 241, 0.12)",
  primaryPressed: "#5255cb",
  destructive: "#d90007",
  destructiveStrong: "#c10007",
  destructiveMuted: "#fef2f2",
  destructiveBorder: "#ffa2a2",
  destructiveForeground: "#c10007",
  success: "#00c950",
  successStrong: "#008236",
  successMuted: "#dcfce7",
  successBorder: "#7bf1a8",
  successForeground: "#016630",
  warning: "#fe9a00",
  warningStrong: "#bb4d00",
  warningMuted: "#fefce8",
  warningBorder: "#ffdf20",
  warningForeground: "#894b00",
  info: "#2b7fff",
  infoStrong: "#1447e6",
  infoMuted: "#eff6ff",
  infoBorder: "#8ec5ff",
  infoForeground: "#1447e6",
  overlay: "rgba(0, 0, 0, 0.5)",
  input: "#767a83",
  inputBackground: "#ffffff",
  cardRing: "rgba(41, 45, 52, 0.1)",
  destructiveTint: "rgba(217, 0, 7, 0.1)",
  onDestructive: "#ffffff",
  onBrandSurface: "rgba(255, 255, 255, 0.16)",
  onCamera: "#ffffff",
  onStatusStrong: "#ffffff",
  camera: "#000000",
  cameraScrim: "rgba(0, 0, 0, 0.6)",
  popoverShadow: "rgba(16, 24, 40, 0.14)",
  appleSignIn: "#000000",
  onAppleSignIn: "#ffffff",
};

export const DARK_COLORS: ThemeColors = {
  background: "#000000",
  shell: "#131417",
  shellAccent: "#26282c",
  tonal: "#1f2124",
  tonalPressed: "#26282c",
  foreground: "#e3e4e8",
  foregroundSecondary: "rgba(227, 228, 232, 0.7)",
  card: "#000000",
  popover: "#17181b",
  muted: "#1a1b1e",
  loadingLogo: "#36393f",
  mutedForeground: "#9ea3ad",
  border: "rgba(255, 255, 255, 0.13)",
  primary: "#6366f1",
  primaryForeground: "#ffffff",
  primaryText: "#8892ff",
  primaryMuted: "rgba(99, 102, 241, 0.2)",
  primarySelected: "rgba(99, 102, 241, 0.24)",
  primaryPressed: "#5255cb",
  destructive: "#ff6467",
  destructiveStrong: "#c10007",
  destructiveMuted: "#460809",
  destructiveBorder: "#9f0712",
  destructiveForeground: "#ffa2a2",
  success: "#00c950",
  successStrong: "#008236",
  successMuted: "#032e15",
  successBorder: "#016630",
  successForeground: "#7bf1a8",
  warning: "#fe9a00",
  warningStrong: "#bb4d00",
  warningMuted: "#432004",
  warningBorder: "#894b00",
  warningForeground: "#ffdf20",
  info: "#2b7fff",
  infoStrong: "#1447e6",
  infoMuted: "#162456",
  infoBorder: "#193cb8",
  infoForeground: "#8ec5ff",
  overlay: "rgba(0, 0, 0, 0.6)",
  input: "#787c85",
  inputBackground: "rgba(255, 255, 255, 0.04)",
  cardRing: "rgba(227, 228, 232, 0.1)",
  destructiveTint: "rgba(255, 100, 103, 0.2)",
  onDestructive: "#111214",
  onBrandSurface: "rgba(255, 255, 255, 0.16)",
  onCamera: "#ffffff",
  onStatusStrong: "#ffffff",
  camera: "#000000",
  cameraScrim: "rgba(0, 0, 0, 0.6)",
  popoverShadow: "rgba(0, 0, 0, 0.5)",
  appleSignIn: "#ffffff",
  onAppleSignIn: "#000000",
};

export const RADIUS = { sm: 4, md: 6, lg: 8, xl: 12, full: 999 } as const;

export const CONTROL_RADIUS = RADIUS.lg;
export const CONTROL_CORNER_RADII = {
  topStart: CONTROL_RADIUS,
  topEnd: CONTROL_RADIUS,
  bottomStart: CONTROL_RADIUS,
  bottomEnd: CONTROL_RADIUS,
} as const;
export const BADGE_RADIUS = RADIUS.sm;
export const CARD_ART_RADIUS = 12;
export const SURFACE_RADIUS = RADIUS.xl;
export const CARD_THUMBNAIL_RADIUS = 4;
export const CARD_ART_BADGE_RADIUS = CARD_THUMBNAIL_RADIUS;
export const CONTROL_PADDING_HORIZONTAL = 12;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const FONT_SIZE = {
  "2xs": 12,
  xs: 14,
  sm: 15,
  base: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 30,
  "4xl": 34,
  display: 42,
} as const;

export const SCREEN_GUTTER = 16;

export const FONT_FAMILY = {
  regular: "Figtree_400Regular",
  medium: "Figtree_500Medium",
  semibold: "Figtree_600SemiBold",
  bold: "Figtree_700Bold",
  headingMedium: "Figtree_600SemiBold",
  headingSemibold: "Figtree_700Bold",
  mono: "JetBrainsMono_400Regular",
} as const;

export const STATUS_BADGE_BORDER_ALPHA_HEX = "80";
export const DARK_PRIMARY_TEXT_MIN_LIGHTNESS = 0.72;
export const PRIMARY_MUTED_ALPHA = { light: 0.1, dark: 0.2 } as const;
export const PRIMARY_SELECTED_ALPHA = { light: 0.12, dark: 0.24 } as const;
export const PRIMARY_PRESSED_LIGHTNESS_SCALE = 0.88;

export const FLOATING_BUTTON_SHADOW = {
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 12,
  elevation: 6,
} as const;
