import { useOrgThemeColors } from "@/hooks/use-org-theme-colors";
import type { CameraColorScopeProps } from "@/lib/interfaces/scanner";
import { NativeColorSchemeContext } from "@/lib/native-color-scheme-context";
import { ThemeColorsContext } from "@/lib/theme-context";

export function CameraColorScope({ children }: CameraColorScopeProps) {
  const cameraColors = useOrgThemeColors(true);
  return (
    <ThemeColorsContext.Provider value={cameraColors}>
      <NativeColorSchemeContext.Provider value="dark">{children}</NativeColorSchemeContext.Provider>
    </ThemeColorsContext.Provider>
  );
}
