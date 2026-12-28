import { LAYERED_OVERLAY_BACKDROP_CLASS, OVERLAY_BACKDROP_CLASS } from "@/lib/constants/ui";
import { OverlayDepthContext } from "@/lib/overlay-depth-context";
import { useContext } from "react";

export function useOverlayBackdropClass(): string {
  return useContext(OverlayDepthContext) > 1 ? LAYERED_OVERLAY_BACKDROP_CLASS : OVERLAY_BACKDROP_CLASS;
}
