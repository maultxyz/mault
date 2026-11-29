import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { SETTINGS_SECTIONS } from "@/lib/constants/settings";

export function useSettingsSections() {
  const hasBusinessTools = useHasBusinessTools();
  return SETTINGS_SECTIONS.filter(
    (section) =>
      (!("hostedOnly" in section) || AUTH_PROVIDER !== "local") &&
      (section.path !== "pricing" || !hasBusinessTools),
  );
}
