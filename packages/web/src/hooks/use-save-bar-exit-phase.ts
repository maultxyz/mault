import {
  SAVE_BAR_EXIT_MS,
  SAVE_BAR_RECENT_SAVE_WINDOW_MS,
  SAVE_BAR_SAVED_HOLD_MS,
} from "@/lib/constants/motion";
import type { SaveBarTransitionState } from "@/lib/interfaces/save-bar";
import { useCallback, useEffect, useState } from "react";

export function useSaveBarExitPhase(show: boolean, isSaving: boolean) {
  const [transition, setTransition] = useState<SaveBarTransitionState>({
    show,
    isSaving,
    savedSinceShown: isSaving,
    discarding: false,
    exitPhase: null,
  });

  if (transition.show !== show || transition.isSaving !== isSaving) {
    const hides = transition.show && !show;
    const savedJustBefore = transition.savedSinceShown || isSaving;
    setTransition({
      show,
      isSaving,
      savedSinceShown: show ? savedJustBefore : false,
      discarding: show ? transition.discarding : false,
      exitPhase: show
        ? null
        : hides
          ? !transition.discarding && savedJustBefore
            ? "saved"
            : null
          : transition.exitPhase,
    });
  }

  const { savedSinceShown, exitPhase } = transition;

  useEffect(() => {
    if (!savedSinceShown || isSaving || !show) return;
    const timer = setTimeout(
      () => setTransition((current) => ({ ...current, savedSinceShown: false })),
      SAVE_BAR_RECENT_SAVE_WINDOW_MS,
    );
    return () => clearTimeout(timer);
  }, [savedSinceShown, isSaving, show]);

  useEffect(() => {
    if (!exitPhase) return;
    const timer = setTimeout(
      () =>
        setTransition((current) => ({
          ...current,
          exitPhase: current.exitPhase === "saved" ? "leaving" : null,
        })),
      exitPhase === "saved" ? SAVE_BAR_SAVED_HOLD_MS : SAVE_BAR_EXIT_MS,
    );
    return () => clearTimeout(timer);
  }, [exitPhase]);

  const markDiscarding = useCallback(
    () => setTransition((current) => ({ ...current, discarding: true })),
    [],
  );

  return { exitPhase, markDiscarding };
}
