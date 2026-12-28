import { useMemo } from "react";
import { useTheme } from "@/hooks/use-theme";
import type { PopoverColorScopeProps } from "@/lib/interfaces/ui";
import { ThemeColorsContext } from "@/lib/theme-context";

export function PopoverColorScope({ children }: PopoverColorScopeProps) {
  const colors = useTheme();
  const popoverColors = useMemo(() => ({ ...colors, background: colors.popover, card: colors.popoverCard }), [colors]);
  return <ThemeColorsContext.Provider value={popoverColors}>{children}</ThemeColorsContext.Provider>;
}
