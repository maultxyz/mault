import type { GuideStepFlow, GuideStepFlowOptions } from "@/lib/interfaces/guide";
import { useCallback } from "react";

export function useGuideStepFlow({
  orderedStepKeys,
  checked,
  toggle,
  stepAnchorId,
  completionAnchorId,
}: GuideStepFlowOptions): GuideStepFlow {
  const currentStepKey = orderedStepKeys.find((key) => !checked[key]) ?? null;
  const doneCount = orderedStepKeys.filter((key) => checked[key]).length;

  const completeAndAdvance = useCallback(
    (key: string) => {
      if (!checked[key]) toggle(key);
      const index = orderedStepKeys.indexOf(key);
      const isOpen = (candidate: string) =>
        candidate !== key && !checked[candidate];
      const nextKey =
        orderedStepKeys.slice(index + 1).find(isOpen) ??
        orderedStepKeys.find(isOpen) ??
        null;
      requestAnimationFrame(() => {
        const target = document.getElementById(
          nextKey ? stepAnchorId(nextKey) : completionAnchorId,
        );
        if (!target) return;
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        target.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          block: "start",
        });
        const focusTarget = nextKey ? document.getElementById(nextKey) : target;
        focusTarget?.focus({ preventScroll: true });
      });
    },
    [checked, toggle, orderedStepKeys, stepAnchorId, completionAnchorId],
  );

  return { currentStepKey, doneCount, completeAndAdvance };
}
