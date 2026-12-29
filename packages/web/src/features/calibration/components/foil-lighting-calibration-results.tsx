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
  areSameFoilLightingSettings,
  formatCameraExposure,
  formatColorShift,
  formatLedNumbers,
} from "@/features/calibration/lib/foil-lighting-calibration";
import { downloadBlob } from "@/lib/download";
import type {
  FoilLightingCalibrationResultColumn,
  FoilLightingCalibrationResultRow,
  FoilLightingCalibrationResultsProps,
} from "@/lib/interfaces/calibration";
import {
  FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
  evaluateFoilColorShiftSettings,
  foilLightingSharedCameraExposures,
} from "@magic-vault/shared";
import { IconDownload, IconRestore, IconSparkles } from "@tabler/icons-react";
import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";

export function FoilLightingCalibrationResults({
  draft,
  cards,
  samples,
  recommendation,
  detectionCameraExposureFor,
}: FoilLightingCalibrationResultsProps) {
  const { t } = useTranslation("calibration");
  const headingId = useId();
  const { settingsInUse } = draft;
  const usesGenericSettings = draft.gameKey !== null && draft.settings === null;
  const cameraExposureInUse = detectionCameraExposureFor(settingsInUse);
  const evaluationInUse = useMemo(
    () =>
      !settingsInUse || cameraExposureInUse === null
        ? null
        : evaluateFoilColorShiftSettings(
            samples,
            settingsInUse,
            cameraExposureInUse,
          ),
    [samples, settingsInUse, cameraExposureInUse],
  );

  if (!recommendation) {
    return (
      <Callout>
        {samples.length > 0 && foilLightingSharedCameraExposures(samples).length === 0
          ? t("foilLightingCalibration.noSharedExposure")
          : t("foilLightingCalibration.needMoreCards", {
              count: FOIL_LIGHTING_CALIBRATION_MIN_CARDS_PER_FINISH,
            })}
      </Callout>
    );
  }

  const isRecommendationInUse =
    draft.settings !== null &&
    areSameFoilLightingSettings(draft.settings, recommendation.settings);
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
  const rows: FoilLightingCalibrationResultRow[] = [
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
    ...(recommendation.settings.colorShiftMethod || settingsInUse?.colorShiftMethod
      ? [
          {
            key: "colorShiftMethod",
            label: t("foilLightingCalibration.rows.colorShiftMethod"),
            valueOf: ({ settings }: FoilLightingCalibrationResultColumn) =>
              t(
                `foilLightingCalibration.methods.${settings.colorShiftMethod ?? "standard"}`,
              ),
          },
        ]
      : []),
    {
      key: "colorShiftThreshold",
      label: t("foilLightingCalibration.rows.colorShiftThreshold"),
      valueOf: ({ settings }) => formatColorShift(settings.colorShiftThreshold),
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
  const inUseColumn: FoilLightingCalibrationResultColumn | null = settingsInUse && {
    settings: settingsInUse,
    cameraExposure: cameraExposureInUse,
    evaluation: evaluationInUse,
  };
  const recommendedColumn: FoilLightingCalibrationResultColumn = {
    settings: recommendation.settings,
    cameraExposure: recommendation.settings.cameraExposure ?? null,
    evaluation: recommendation.evaluation,
  };

  const downloadMeasurements = () =>
    downloadBlob(
      new Blob(
        [
          JSON.stringify(
            cards.map(
              ({ gameKey, cardNumber, isFoil, isRemoved, profilesByCameraExposure }) => ({
                gameKey: gameKey ?? null,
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
      "foil-color-shift-calibration.json",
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
            {inUseColumn && (
              <TableHead scope="col">
                {usesGenericSettings
                  ? t("foilLightingCalibration.byGame.genericColumn")
                  : t("foilLightingCalibration.inUseColumn")}
              </TableHead>
            )}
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
              {inUseColumn && <TableCell>{row.valueOf(inUseColumn)}</TableCell>}
              <TableCell>{row.valueOf(recommendedColumn)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-xs text-foreground/70">
        {t("foilLightingCalibration.colorShiftRange", {
          lowestFoil: formatColorShift(
            recommendation.evaluation.lowestFoilColorShift,
          ),
          highestNonFoil: formatColorShift(
            recommendation.evaluation.highestNonFoilColorShift,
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
            {draft.gameKey === null
              ? t("foilLightingCalibration.clearSettings")
              : t("foilLightingCalibration.byGame.useGeneric")}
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
