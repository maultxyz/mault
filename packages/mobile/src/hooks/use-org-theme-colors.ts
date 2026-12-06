import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ORG_THEME_COLORS } from "@magic-vault/shared";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { useActiveOrgId } from "@/hooks/use-org";
import { DARK_COLORS, LIGHT_COLORS } from "@/lib/constants/theme";
import type { ThemeColors } from "@/lib/interfaces/theme";
import { applyPrimaryColor } from "@/lib/primary-color";

export function useOrgThemeColors(dark: boolean): ThemeColors {
  const { data } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  const primaryName = data?.primaryColor ?? null;
  return useMemo(
    () =>
      applyPrimaryColor(
        dark ? DARK_COLORS : LIGHT_COLORS,
        ORG_THEME_COLORS.find((color) => color.name === primaryName) ?? null,
        dark,
      ),
    [dark, primaryName],
  );
}
