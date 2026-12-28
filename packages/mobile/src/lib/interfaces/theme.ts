import type { THEME_PREFERENCES } from "@/lib/constants/ui";
import type { ReactNode } from "react";

import type { FONT_SIZE } from "@/lib/constants/theme";

export interface ThemeColors {
  background: string;
  tonal: string;
  tonalPressed: string;
  foreground: string;
  foregroundSecondary: string;
  card: string;
  popover: string;
  popoverCard: string;
  muted: string;
  loadingLogo: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  primaryText: string;
  primaryMuted: string;
  primarySelected: string;
  primaryPressed: string;
  destructive: string;
  destructiveStrong: string;
  destructiveMuted: string;
  destructiveForeground: string;
  success: string;
  successStrong: string;
  successMuted: string;
  successForeground: string;
  warning: string;
  warningStrong: string;
  warningMuted: string;
  warningForeground: string;
  info: string;
  infoStrong: string;
  infoMuted: string;
  infoForeground: string;
  overlay: string;
  input: string;
  inputBackground: string;
  cardRing: string;
  destructiveTint: string;
  onDestructive: string;
  onBrandSurface: string;
  onCamera: string;
  onStatusStrong: string;
  camera: string;
  cameraScrim: string;
  popoverShadow: string;
  appleSignIn: string;
  onAppleSignIn: string;
}

export type FontSize = keyof typeof FONT_SIZE;

export type NativeColorScheme = "light" | "dark";

export type StatusTone = "info" | "success" | "warning" | "destructive";

export interface OrgThemeProviderProps {
  children: ReactNode;
}

export type ThemePreference = (typeof THEME_PREFERENCES)[number];
