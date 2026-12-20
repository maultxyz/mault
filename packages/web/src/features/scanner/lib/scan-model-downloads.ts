import type { TFunction } from "i18next";
import { VISION_MODEL_DOWNLOAD_GROUPS } from "@/lib/constants/scanner";
import type {
  VisionModelDownloadProgress,
  VisionModelDownloadStatus,
} from "@/lib/interfaces/scanner";

export function modelDownloadText(
  t: TFunction<"scanner">,
  download: VisionModelDownloadStatus,
): string {
  return download.percent === null
    ? t(`scannerOverlay.modelDownloads.${download.group}NoPercent`)
    : t(`scannerOverlay.modelDownloads.${download.group}`, { percent: download.percent });
}

export function combinedModelDownloadText(
  t: TFunction<"scanner">,
  downloads: VisionModelDownloadStatus[],
): string {
  const knownPercents = downloads.flatMap((download) =>
    download.percent === null ? [] : [download.percent],
  );
  return knownPercents.length < downloads.length
    ? t("scannerOverlay.modelDownloads.combinedNoPercent")
    : t("scannerOverlay.modelDownloads.combined", { percent: Math.min(...knownPercents) });
}

export function scanModelDownloadStatuses(
  downloads: ReadonlyMap<string, VisionModelDownloadProgress>,
): VisionModelDownloadStatus[] {
  return VISION_MODEL_DOWNLOAD_GROUPS.flatMap(({ group, models }) => {
    const active = models
      .map((model) => downloads.get(model.sha256))
      .filter((progress) => progress !== undefined);
    if (!active.length) return [];
    const totalBytes = active.reduce<number | null>(
      (sum, progress) =>
        sum === null || progress.totalBytes === null ? null : sum + progress.totalBytes,
      0,
    );
    const receivedBytes = active.reduce((sum, progress) => sum + progress.receivedBytes, 0);
    return [
      {
        group,
        percent: totalBytes ? Math.min(99, Math.floor((receivedBytes / totalBytes) * 100)) : null,
      },
    ];
  });
}
