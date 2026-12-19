import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  areSameFoilGlintSettings,
  formatCameraExposure,
  formatGlintShare,
  formatLedNumbers,
} from "@/features/calibration/lib/foil-glint-calibration";
import { downloadBlob } from "@/lib/download";
import type {
  FoilGlintCalibrationResultRow,
  FoilGlintCalibrationResultsProps,
} from "@/lib/interfaces/calibration";
import {
  FOIL_GLINT_CALIBRATION_MIN_CARDS_PER_FINISH,
  FOIL_GLINT_DEFAULT_DETECTION_SETTINGS,
  evaluateFoilGlintSettings,
  foilGlintSharedCameraExposures,
} from "@magic-vault/shared";
import { IconDownload, IconRestore, IconSparkles } from "@tabler/icons-react";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function FoilGlintCalibrationResults({
  draft,
  cards,
  samples,
  recommendation,
  detectionCameraExposureFor,
}: FoilGlintCalibrationResultsProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const settingsInUse = draft.settings ?? FOIL_GLINT_DEFAULT_DETECTION_SETTINGS;
  const cameraExposureInUse = detectionCameraExposureFor(draft.settings);
  const evaluationInUse = useMemo(
    () =>
      cameraExposureInUse === null
        ? null
        : evaluateFoilGlintSettings(
            samples,
            settingsInUse,
            cameraExposureInUse,
          ),
    [samples, settingsInUse, cameraExposureInUse],
  );

  if (!recommendation) {
    return (
      <Callout>
        {samples.length > 0 && foilGlintSharedCameraExposures(samples).length === 0
          ? t("foilLightingCalibration.noSharedExposure")
          : t("foilLightingCalibration.needMoreCards", {
              count: FOIL_GLINT_CALIBRATION_MIN_CARDS_PER_FINISH,
            })}
      </Callout>
    );
  }

  const isRecommendationInUse = areSameFoilGlintSettings(
    settingsInUse,
    recommendation.settings,
  );
  const cardCountsText = (
    errorCount: number | undefined,
    cardCount: number,
  ) =>
    errorCount === undefined
      ? t("foilLightingCalibration.notMeasurable")
      : t("foilLightingCalibration.errorCount", {
          count: errorCount,
          total: cardCount,
        });
  const rows: FoilGlintCalibrationResultRow[] = [
    {
      key: "missedFoil",
      label: t("foilLightingCalibration.rows.missedFoil"),
      valueOf: ({ evaluation }) =>
        cardCountsText(evaluation?.missedFoilCount, recommendation.evaluation.foilCardCount),
    },
    {
      key: "falseFoil",
      label: t("foilLightingCalibration.rows.falseFoil"),
      valueOf: ({ evaluation }) =>
        cardCountsText(
          evaluation?.falseFoilCount,
          recommendation.evaluation.nonFoilCardCount,
        ),
    },
    {
      key: "leds",
      label: t("foilLightingCalibration.rows.leds"),
      valueOf: ({ settings }) => formatLedNumbers(settings.litLedKeys),
    },
    {
      key: "threshold",
      label: t("foilLightingCalibration.rows.threshold"),
      valueOf: ({ settings }) => formatGlintShare(settings.glintShareThreshold),
    },
    {
      key: "unlitLevel",
      label: t("foilLightingCalibration.rows.unlitLevel"),
      valueOf: ({ settings }) => String(settings.glintMaxUnlitLevel),
    },
    {
      key: "clippedLevel",
      label: t("foilLightingCalibration.rows.clippedLevel"),
      valueOf: ({ settings }) => String(settings.clippedChannelLevel),
    },
    {
      key: "cameraExposure",
      label: t("foilLightingCalibration.rows.cameraExposure"),
      valueOf: ({ cameraExposure }) =>
        cameraExposure === null
          ? t("foilLightingCalibration.notMeasurable")
          : formatCameraExposure(cameraExposure),
    },
  ];

  const downloadMeasurements = () =>
    downloadBlob(
      new Blob(
        [
          JSON.stringify(
            cards.map(
              ({ cardNumber, isFoil, isRemoved, profilesByCameraExposure }) => ({
                cardNumber,
                isFoil,
                isRemoved,
                profilesByCameraExposure,
              }),
            ),
          ),
        ],
        { type: "application/json" },
      ),
      "foil-glint-calibration.json",
    );

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-xs font-medium">
        {t("foilLightingCalibration.resultsHeading")}
      </h3>
      <Table className="tabular-nums">
        <TableHeader>
          <TableRow>
            <TableHead scope="col">
              <span className="sr-only">
                {t("foilLightingCalibration.settingColumn")}
              </span>
            </TableHead>
            <TableHead scope="col">
              {draft.settings
                ? t("foilLightingCalibration.inUseColumn")
                : t("foilLightingCalibration.defaultColumn")}
            </TableHead>
            <TableHead scope="col">
              {t("foilLightingCalibration.recommendedColumn")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.key}>
              <TableHead scope="row" className="font-normal">
                {row.label}
              </TableHead>
              <TableCell>
                {row.valueOf({
                  settings: settingsInUse,
                  cameraExposure: cameraExposureInUse,
                  evaluation: evaluationInUse,
                })}
              </TableCell>
              <TableCell>
                {row.valueOf({
                  settings: recommendation.settings,
                  cameraExposure: recommendation.settings.cameraExposure ?? null,
                  evaluation: recommendation.evaluation,
                })}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.glintRange", {
          lowestFoil: formatGlintShare(
            recommendation.evaluation.lowestFoilGlintShare,
          ),
          highestNonFoil: formatGlintShare(
            recommendation.evaluation.highestNonFoilGlintShare,
          ),
        })}
      </p>
      {recommendation.evaluation.missedFoilCount +
        recommendation.evaluation.falseFoilCount >
        0 && (
        <Callout variant="warning">
          {t("foilLightingCalibration.notSeparable")}
        </Callout>
      )}
      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          disabled={isRecommendationInUse}
          onClick={() => {
            draft.setSettings(recommendation.settings);
          }}
        >
          <IconSparkles />
          {isRecommendationInUse
            ? t("foilLightingCalibration.recommendationInUse")
            : t("foilLightingCalibration.useRecommendation")}
        </Button>
        {draft.settings && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              draft.setSettings(null);
            }}
          >
            <IconRestore />
            {t("foilLightingCalibration.useDefaults")}
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={downloadMeasurements}>
          <IconDownload />
          {t("foilLightingCalibration.download")}
        </Button>
      </div>
    </section>
  );
}
