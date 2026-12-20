import { DeviceSettingBadge } from "@/components/device-setting-badge";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { browserMustUsePiCamera, isPiRelayTrack } from "@/features/scanner/lib/pi-camera";

export function BrowserCameraSettingBadge() {
  const { stream } = useCameraContext();
  const track = stream?.getVideoTracks()[0];
  if (browserMustUsePiCamera() || (track && isPiRelayTrack(track))) return null;
  return <DeviceSettingBadge />;
}
