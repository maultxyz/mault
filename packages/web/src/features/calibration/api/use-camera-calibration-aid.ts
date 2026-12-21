import {
  CAMERA_CALIBRATION_AID_PARAM,
  CAMERA_CALIBRATION_AID_PARAM_VALUES,
} from "@/lib/constants/calibration";
import type {
  CameraCalibrationAid,
  CameraCalibrationAidLocationState,
  CameraCalibrationAidNavigation,
} from "@/lib/interfaces/calibration";
import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export function useCameraCalibrationAid(
  availableAids: readonly CameraCalibrationAid[],
): CameraCalibrationAidNavigation {
  const location = useLocation();
  const navigate = useNavigate();
  const paramValue = new URLSearchParams(location.search).get(
    CAMERA_CALIBRATION_AID_PARAM,
  );
  const openedAid =
    availableAids.find(
      (aid) => CAMERA_CALIBRATION_AID_PARAM_VALUES[aid] === paramValue,
    ) ?? null;
  const isOpenedFromCameraPage =
    (location.state as CameraCalibrationAidLocationState | null)
      ?.isOpenedFromCameraPage === true;

  const openAid = useCallback(
    (aid: CameraCalibrationAid) => {
      const search = new URLSearchParams(location.search);
      search.set(CAMERA_CALIBRATION_AID_PARAM, CAMERA_CALIBRATION_AID_PARAM_VALUES[aid]);
      const state: CameraCalibrationAidLocationState = {
        isOpenedFromCameraPage: true,
      };
      navigate({ search: search.toString() }, { state });
    },
    [location.search, navigate],
  );

  const closeAid = useCallback(() => {
    if (isOpenedFromCameraPage) {
      navigate(-1);
      return;
    }
    const search = new URLSearchParams(location.search);
    search.delete(CAMERA_CALIBRATION_AID_PARAM);
    navigate({ search: search.toString() }, { replace: true });
  }, [isOpenedFromCameraPage, location.search, navigate]);

  return { openedAid, openAid, closeAid };
}
