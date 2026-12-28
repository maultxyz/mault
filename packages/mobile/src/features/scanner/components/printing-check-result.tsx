import { DISTANCE_THRESHOLD, printingMatchScore } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ScanPhoto } from "@/components/cards/scan-photo";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Surface } from "@/components/ui/surface";
import { SPACING } from "@/lib/constants/theme";
import type { PrintingCheckResultProps } from "@/lib/interfaces/scanner";
import { absoluteUrl } from "@/lib/url";

export function PrintingCheckResult({ outcome: { score, scan } }: PrintingCheckResultProps) {
  const { t } = useTranslation();
  if (!score.card) return <Callout tone="warning" title={t("printingCheck.notSynced")} />;
  const matchScore = Math.round(
    printingMatchScore(score.card.distance, score.distanceThreshold ?? DISTANCE_THRESHOLD),
  );
  const isAccepted = scan.card?.id === score.card.id;
  const verdict = !scan.card
    ? t("printingCheck.verdict.noMatch")
    : !isAccepted
      ? t("printingCheck.verdict.otherCard", {
          name: scan.card.name,
          set: scan.card.set,
          number: scan.card.collectorNumber,
        })
      : scan.matched?.diagnostics?.matchedBy === "ocr"
        ? t("printingCheck.verdict.acceptByText")
        : t("printingCheck.verdict.acceptByImage");
  const nearest = score.nearest && score.nearest.id !== score.card.id ? score.nearest : null;
  const scoreLabel = t("printingCheck.scoreValue", { score: matchScore });
  return (
    <Surface style={{ gap: SPACING.md }}>
      <Callout tone={isAccepted ? "success" : "warning"} title={verdict} />
      <View style={{ gap: SPACING.xs }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: SPACING.sm }}>
          <AppText size="sm" weight="medium">
            {t("printingCheck.score")}
          </AppText>
          <AppText size="lg" weight="semibold">
            {scoreLabel}
          </AppText>
        </View>
        <ProgressBar fraction={matchScore / 100} accessibilityValue={{ min: 0, max: 100, now: matchScore, text: scoreLabel }} />
        <AppText size="xs" tone="secondary">
          {t("printingCheck.scoreHelp")}
        </AppText>
      </View>
      <View style={{ flexDirection: "row", gap: SPACING.md }}>
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <ScanPhoto imageUrl={scan.capturedImageUrl} accessibilityLabel={t("printingCheck.scannedImage")} />
          <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
            {t("printingCheck.scanned")}
          </AppText>
        </View>
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <ScanPhoto
            imageUrl={absoluteUrl(score.card.image?.normal ?? score.card.image?.small) ?? null}
            accessibilityLabel={score.card.name}
          />
          <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
            {t("printingCheck.catalog")}
          </AppText>
        </View>
      </View>
      {nearest ? (
        <AppText size="xs" tone="secondary">
          {t("printingCheck.nearest", { name: nearest.name, set: nearest.set, number: nearest.collectorNumber })}
        </AppText>
      ) : null}
    </Surface>
  );
}
