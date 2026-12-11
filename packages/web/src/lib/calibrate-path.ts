import { CALIBRATE_PATH } from "@/lib/constants/calibration";

export function isCalibratePath(pathname: string): boolean {
  return pathname === CALIBRATE_PATH || pathname.startsWith(`${CALIBRATE_PATH}/`);
}
