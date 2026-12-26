import { piHostSupports } from "@magic-vault/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SelectField } from "@/components/ui/select-field";
import { Skeleton } from "@/components/ui/skeleton";
import { SliderField } from "@/components/ui/slider-field";
import { SwitchRow } from "@/components/ui/switch-row";
import { ScanRegionDragSurface } from "@/features/calibration/components/scan-region-drag-surface";
import { LINKED_PI_CAMERA_DEFAULT_ASPECT_RATIO } from "@/lib/constants/linked-pi-camera";
import { RASPBERRY_PIS_SETTINGS_ROUTE } from "@/lib/constants/raspberry-pis";
import { SPACING } from "@/lib/constants/theme";
import type { LinkedPiCameraSectionProps } from "@/lib/interfaces/linked-pi-camera";

export function LinkedPiCameraSection({ host, camera, region, onRegionChange }: LinkedPiCameraSectionProps) {
  const { t } = useTranslation();
  const [isChoosingCamera, setIsChoosingCamera] = useState(false);
  const { name } = host;
  if (!host.connected || !piHostSupports(host, "cameraHelper")) {
    const notice = host.connected ? "updateRequired" : "offline";
    return (
      <Callout
        tone="warning"
        title={t(`calibration.linkedPi.${notice}Title`, { name })}
        description={t(`calibration.linkedPi.${notice}`)}
        action={
          <Button
            size="sm"
            variant="secondary"
            label={t("calibration.linkedPi.openRaspberryPis")}
            onPress={() => router.push(RASPBERRY_PIS_SETTINGS_ROUTE)}
          />
        }
      />
    );
  }
  if (camera.error) {
    return (
      <QueryErrorState
        title={t("calibration.linkedPi.unavailable", { name })}
        error={camera.error}
        onRetry={camera.retry}
        isRetrying={camera.isRetrying}
      />
    );
  }
  const phase = host.scanState?.phase;
  const isScanning = phase === "running" || phase === "paused";
  const { focusRange, zoomRange } = camera.health ?? { focusRange: null, zoomRange: null };
  const currentCamera = camera.cameras.find(({ id }) => id === camera.cameraId);

  return (
    <View style={{ gap: SPACING.md }}>
      <AppText size="xs" tone="secondary">
        {t("calibration.linkedPi.description", { name })}
      </AppText>
      <ScanRegionDragSurface
        region={region}
        onChange={onRegionChange}
        aspectRatio={camera.health?.aspectRatio ?? LINKED_PI_CAMERA_DEFAULT_ASPECT_RATIO}
      >
        {camera.imageUri ? (
          <Image
            source={{ uri: camera.imageUri }}
            accessible
            accessibilityLabel={t("calibration.linkedPi.imageLabel", { name })}
            contentFit="cover"
            cachePolicy="none"
            transition={0}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View accessible accessibilityLabel={t("calibration.linkedPi.loading")} style={StyleSheet.absoluteFill}>
            <Skeleton height="100%" radius={0} />
          </View>
        )}
      </ScanRegionDragSurface>
      {camera.cameras.length > 1 ? (
        <SelectField
          label={t("calibration.linkedPi.camera")}
          value={currentCamera?.label ?? null}
          placeholder={t("calibration.linkedPi.camera")}
          onPress={() => setIsChoosingCamera(true)}
        />
      ) : null}
      {isScanning && (focusRange || zoomRange) ? (
        <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
          {t("calibration.linkedPi.scanRunning", { name })}
        </AppText>
      ) : null}
      {zoomRange && camera.zoom !== null ? (
        <SliderField
          label={t("calibration.linkedPi.zoom")}
          description={t("calibration.linkedPi.zoomHint")}
          valueLabel={String(camera.zoom)}
          accessibilityLabel={t("calibration.linkedPi.zoom")}
          min={zoomRange.min}
          max={zoomRange.max}
          step={zoomRange.step}
          value={camera.zoom}
          disabled={isScanning}
          onValueChange={camera.setZoom}
        />
      ) : null}
      {focusRange ? (
        <>
          <SwitchRow
            title={t("calibration.linkedPi.autoFocus")}
            description={t("calibration.linkedPi.autoFocusHint")}
            value={camera.focus === null}
            disabled={isScanning}
            onValueChange={(isAuto) => camera.setFocus(isAuto ? null : (camera.health?.focus ?? focusRange.min))}
          />
          {camera.focus !== null ? (
            <SliderField
              label={t("calibration.linkedPi.focus")}
              valueLabel={String(camera.focus)}
              accessibilityLabel={t("calibration.linkedPi.focus")}
              min={focusRange.min}
              max={focusRange.max}
              step={focusRange.step}
              value={camera.focus}
              disabled={isScanning}
              onValueChange={camera.setFocus}
            />
          ) : null}
        </>
      ) : null}
      <OptionSheet
        visible={isChoosingCamera}
        title={t("calibration.linkedPi.camera")}
        options={camera.cameras.map(({ id, label }) => ({ value: id, label }))}
        selected={camera.cameraId ? [camera.cameraId] : []}
        onSelect={(cameraId) => {
          setIsChoosingCamera(false);
          camera.selectCamera(cameraId);
        }}
        onClose={() => setIsChoosingCamera(false)}
      />
    </View>
  );
}
