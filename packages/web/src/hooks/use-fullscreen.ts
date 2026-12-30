import { FULLSCREEN_DISPLAY_MODE_MEDIA_QUERY } from "@/lib/constants/ui";
import { useCallback, useSyncExternalStore } from "react";

function subscribeToFullscreenChanges(onChange: () => void) {
  const displayMode = window.matchMedia(FULLSCREEN_DISPLAY_MODE_MEDIA_QUERY);
  document.addEventListener("fullscreenchange", onChange);
  displayMode.addEventListener("change", onChange);
  return () => {
    document.removeEventListener("fullscreenchange", onChange);
    displayMode.removeEventListener("change", onChange);
  };
}

function readIsFullscreen() {
  return (
    !!document.fullscreenElement ||
    window.matchMedia(FULLSCREEN_DISPLAY_MODE_MEDIA_QUERY).matches
  );
}

export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(
    subscribeToFullscreenChanges,
    readIsFullscreen,
    () => false,
  );
  const canUseFullscreen =
    typeof document !== "undefined" && document.fullscreenEnabled;
  const enterFullscreen = useCallback(() => {
    void document.documentElement.requestFullscreen().catch(() => {});
  }, []);
  return { isFullscreen, canUseFullscreen, enterFullscreen };
}
