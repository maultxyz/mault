import { SaveBarGroup } from "@/components/save-bar-group";
import { SettingsSections } from "@/components/settings-section";
import { useBilling } from "@/features/billing/api/use-billing";
import { NoGameBanner } from "@/features/bins/components/no-game-banner";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useSoundAndLightRulesEnabled } from "@/features/led-rules/api/use-sound-and-light-rules-enabled";
import { LedRuleList } from "@/features/led-rules/components/led-rule-list";
import { LedRuleListSkeleton } from "@/features/led-rules/components/led-rule-skeletons";
import { SoundClipLibrary } from "@/features/sounds/components/sound-clip-library";
import { SoundRuleList } from "@/features/sounds/components/sound-rule-list";
import { useTranslation } from "react-i18next";

export default function SettingsSoundsPage() {
  const { t } = useTranslation("sounds");
  const { activeCollection } = useCollections();
  const { billing } = useBilling();
  const isLedRulesEnabled = useFeatureFlag("ledRules");
  const isSoundAndLightRulesEnabled = useSoundAndLightRulesEnabled();
  const game = activeCollection?.game;
  const subtitleKeys = isSoundAndLightRulesEnabled
    ? { withGame: "subtitleUnified", noGame: "subtitleUnifiedNoGame" } as const
    : isLedRulesEnabled
      ? { withGame: "subtitleWithLights", noGame: "subtitleWithLightsNoGame" } as const
      : { withGame: "subtitle", noGame: "subtitleNoGame" } as const;

  return (
    <SaveBarGroup>
      <p className="text-sm text-foreground/70">
        {game ? t(subtitleKeys.withGame, { game: game.name }) : t(subtitleKeys.noGame)}
      </p>
      <NoGameBanner />
      {game && !isSoundAndLightRulesEnabled && (
        <SettingsSections>
          <SoundRuleList key={game.guid} gameGuid={game.guid} />
        </SettingsSections>
      )}
      {!billing ? (
        <LedRuleListSkeleton />
      ) : (
        isLedRulesEnabled && <LedRuleList key={game?.guid ?? "events"} gameGuid={game?.guid} />
      )}
      <SettingsSections>
        <SoundClipLibrary />
      </SettingsSections>
    </SaveBarGroup>
  );
}
