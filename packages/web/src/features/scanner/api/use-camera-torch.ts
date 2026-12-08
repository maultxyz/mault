import type {
  CameraTorchControl,
  TorchConstraintSet,
} from "@/lib/interfaces/scanner";
import { useCallback, useEffect, useState, type RefObject } from "react";

function videoTrackOf(video: HTMLVideoElement | null): MediaStreamTrack | null {
  const source = video?.srcObject;
  if (!(source instanceof MediaStream)) return null;
  return source.getVideoTracks()[0] ?? null;
}

function supportsTorch(track: MediaStreamTrack | null): boolean {
  if (!track || typeof track.getCapabilities !== "function") return false;
  const capabilities: MediaTrackCapabilities & { torch?: boolean } =
    track.getCapabilities();
  return capabilities.torch === true;
}

export function useCameraTorch(
  videoRef: RefObject<HTMLVideoElement | null>,
  isCameraActive: boolean,
): CameraTorchControl {
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [isOn, setIsOn] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!isCameraActive || !video) {
      setTrack(null);
      setIsOn(false);
      return;
    }
    const readTrack = () => {
      const next = videoTrackOf(video);
      setTrack((current) => {
        if (current !== next) setIsOn(false);
        return next;
      });
    };
    readTrack();
    video.addEventListener("loadedmetadata", readTrack);
    return () => video.removeEventListener("loadedmetadata", readTrack);
  }, [videoRef, isCameraActive]);

  const isSupported = supportsTorch(track);
  const toggle = useCallback(() => {
    if (!track || !supportsTorch(track)) return;
    const next = !isOn;
    const constraint: TorchConstraintSet = { torch: next };
    track
      .applyConstraints({ advanced: [constraint] })
      .then(() => setIsOn(next))
      .catch((error: unknown) =>
        console.warn("Switching the camera light failed:", error),
      );
  }, [track, isOn]);

  return { isSupported, isOn, toggle };
}
