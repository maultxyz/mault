import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CAMERA_OVERLAY_BUTTON_CLASS } from "@/lib/constants/scanner";
import type { CameraOverlayControlsProps } from "@/lib/interfaces/scanner";
import { IconBulb, IconBulbFilled, IconCamera } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CameraOverlayControls({ torch, cameras, activeCameraId, onSelectCamera }: CameraOverlayControlsProps) {
  const { t } = useTranslation("scanner");
  return (
    <div className="absolute top-2 right-2 z-10 flex gap-1.5">
      {cameras.length > 1 && (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<button type="button" aria-label={t("mobileScan.chooseCamera")} className={CAMERA_OVERLAY_BUTTON_CLASS} />}
          >
            <IconCamera aria-hidden className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto max-w-72">
            {cameras.map((camera, index) => (
              <DropdownMenuCheckboxItem
                key={camera.deviceId}
                checked={camera.deviceId === activeCameraId}
                onCheckedChange={() => {
                  if (camera.deviceId !== activeCameraId) onSelectCamera(camera.deviceId);
                }}
              >
                {camera.label || t("mobileScan.cameraFallback", { number: index + 1 })}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {torch.isSupported && (
        <button
          type="button"
          aria-label={t("mobileScan.feedback.torch")}
          aria-pressed={torch.isOn}
          onClick={torch.toggle}
          className={CAMERA_OVERLAY_BUTTON_CLASS}
        >
          {torch.isOn ? <IconBulbFilled aria-hidden className="size-5" /> : <IconBulb aria-hidden className="size-5" />}
        </button>
      )}
    </div>
  );
}
