import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useDesktopAppInfo } from "@/hooks/use-desktop-app-info";

export function useSupportsDiscordPresence(): boolean {
  const isFlagOn = useFeatureFlag("discordRichPresence");
  const { appInfo } = useDesktopAppInfo();
  return isFlagOn && appInfo?.supportsDiscordPresence === true;
}
