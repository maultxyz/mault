import { useLayoutClass } from "@/hooks/use-layout-class";
import { CAMERA_ASPECT_RATIO } from "@/lib/constants/scanner";
import { isTabletDevice } from "@/lib/device";

export function useCameraFrameAspectRatio(): number {
  const { isLandscape } = useLayoutClass();
  return isTabletDevice() && isLandscape ? 1 / CAMERA_ASPECT_RATIO : CAMERA_ASPECT_RATIO;
}
