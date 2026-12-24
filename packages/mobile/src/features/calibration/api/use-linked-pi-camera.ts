import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { piHostSupports, type PiHostSummary } from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  listLinkedPiCameras,
  readLinkedPiCameraHealth,
  setLinkedPiCameraFocus,
  setLinkedPiCameraZoom,
} from "@/features/calibration/api/linked-pi-camera";
import { useLinkedPiCameraFrames } from "@/features/calibration/api/use-linked-pi-camera-frames";
import { createLatestValueSender } from "@/features/calibration/lib/latest-value-sender";
import { useAppState } from "@/hooks/use-app-state";
import { LINKED_PI_CAMERA_CONTROL_DELAY_MS, LINKED_PI_CAMERA_QUERY_KEY } from "@/lib/constants/linked-pi-camera";
import type { LinkedPiCamera, LinkedPiCameraHealth } from "@/lib/interfaces/linked-pi-camera";

export function useLinkedPiCamera(host: PiHostSummary | null): LinkedPiCamera {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const isFocused = useIsFocused();
  const isForeground = useAppState() === "active";
  const hostGuid = host?.connected && piHostSupports(host, "cameraHelper") ? host.guid : null;
  const [chosenCameraId, setChosenCameraId] = useState<string | null>(null);
  const [zoomDraft, setZoomDraft] = useState<number | null>(null);
  const [focusDraft, setFocusDraft] = useState<{ value: number | null } | null>(null);
  const camerasQuery = useQuery({
    queryKey: [LINKED_PI_CAMERA_QUERY_KEY, "devices", hostGuid],
    queryFn: () => listLinkedPiCameras(hostGuid ?? ""),
    enabled: !!hostGuid,
  });
  const cameras = camerasQuery.data ?? [];
  const cameraId = (cameras.find((camera) => camera.id === chosenCameraId) ?? cameras[0])?.id ?? null;
  const healthQueryKey = useMemo(
    () => [LINKED_PI_CAMERA_QUERY_KEY, "health", hostGuid, cameraId] as const,
    [hostGuid, cameraId],
  );
  const healthQuery = useQuery({
    queryKey: healthQueryKey,
    queryFn: () => readLinkedPiCameraHealth(hostGuid ?? "", cameraId),
    enabled: !!hostGuid && camerasQuery.isSuccess,
    refetchOnWindowFocus: false,
  });
  const health = healthQuery.data ?? null;
  const imageUri = useLinkedPiCameraFrames(hostGuid, cameraId, isFocused && isForeground && !!health);

  const reportFailure = useCallback(
    () => showToast({ message: t("calibration.linkedPi.controlFailed"), tone: "destructive" }),
    [showToast, t],
  );
  const zoomSender = useMemo(
    () =>
      createLatestValueSender<number>(
        (value) => setLinkedPiCameraZoom(hostGuid ?? "", cameraId, value),
        () => {
          setZoomDraft(null);
          reportFailure();
          void queryClient.invalidateQueries({ queryKey: healthQueryKey });
        },
        LINKED_PI_CAMERA_CONTROL_DELAY_MS,
      ),
    [cameraId, healthQueryKey, hostGuid, queryClient, reportFailure],
  );
  const focusSender = useMemo(
    () =>
      createLatestValueSender<{ value: number | null; persist: boolean }>(
        ({ value, persist }) => setLinkedPiCameraFocus(hostGuid ?? "", cameraId, value, persist),
        reportFailure,
        LINKED_PI_CAMERA_CONTROL_DELAY_MS,
      ),
    [cameraId, hostGuid, reportFailure],
  );

  const savedFocus = health?.focus ?? null;
  const restoreRef = useRef<(() => void) | null>(null);
  restoreRef.current = focusDraft
    ? () => void focusSender.sendNow({ value: savedFocus, persist: false }).catch(() => undefined)
    : null;
  useEffect(() => () => restoreRef.current?.(), []);

  const discardFocus = () => {
    restoreRef.current?.();
    setFocusDraft(null);
  };

  return {
    cameras,
    cameraId,
    health,
    imageUri,
    isLoading: camerasQuery.isPending || healthQuery.isPending,
    error: health ? null : (camerasQuery.error ?? healthQuery.error),
    isRetrying: camerasQuery.isFetching || healthQuery.isFetching,
    retry: () => void (camerasQuery.isError ? camerasQuery.refetch() : healthQuery.refetch()),
    selectCamera: (nextCameraId) => {
      discardFocus();
      setZoomDraft(null);
      setChosenCameraId(nextCameraId);
    },
    zoom: zoomDraft ?? health?.zoom ?? null,
    setZoom: (value) => {
      setZoomDraft(value);
      zoomSender.schedule(value);
    },
    focus: focusDraft ? focusDraft.value : savedFocus,
    setFocus: (value) => {
      setFocusDraft({ value });
      focusSender.schedule({ value, persist: false });
    },
    isFocusDirty: focusDraft !== null,
    saveFocus: async () => {
      if (!focusDraft) return;
      await focusSender.sendNow({ value: focusDraft.value, persist: true });
      queryClient.setQueryData<LinkedPiCameraHealth>(healthQueryKey, (current) =>
        current ? { ...current, focus: focusDraft.value } : current,
      );
      setFocusDraft(null);
    },
    discardFocus,
  };
}
