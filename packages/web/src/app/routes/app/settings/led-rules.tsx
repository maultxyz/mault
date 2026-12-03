import { Navigate } from "react-router-dom";
import { useBilling } from "@/features/billing/api/use-billing";
import { NoGameBanner } from "@/features/bins/components/no-game-banner";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { LedRuleList } from "@/features/led-rules/components/led-rule-list";
import { LedRuleListSkeleton } from "@/features/led-rules/components/led-rule-skeletons";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { useTranslation } from "react-i18next";

export default function SettingsLedRulesPage() {
  const { t } = useTranslation("led-rules");
  const { activeCollection } = useCollections();
  const { billing } = useBilling();
  const isEnabled = useFeatureFlag("ledRules");
  const game = activeCollection?.game;

  if (!billing) return <LedRuleListSkeleton />;
  if (!isEnabled) return <Navigate to={SETTINGS_PATHS.general} replace />;

  return (
    <>
      <p className="text-sm text-foreground/70">
        {game ? t("subtitle", { game: game.name }) : t("subtitleNoGame")}
      </p>
      <NoGameBanner />
      <LedRuleList key={game?.guid ?? "events"} gameGuid={game?.guid} />
    </>
  );
}
