import { ORG_THEME_COLORS, type OrgThemeColor } from "@magic-vault/shared";

export function applyPrimaryColor(color: OrgThemeColor) {
  document.documentElement.style.setProperty("--primary", color.value);
  document.documentElement.style.setProperty("--primary-foreground", color.fg);
}

export function resetPrimaryColor() {
  document.documentElement.style.removeProperty("--primary");
  document.documentElement.style.removeProperty("--primary-foreground");
}

export function applyPrimaryColorName(name: string | null) {
  const color = name ? ORG_THEME_COLORS.find((c) => c.name === name) : null;
  if (color) {
    applyPrimaryColor(color);
  } else {
    resetPrimaryColor();
  }
}
