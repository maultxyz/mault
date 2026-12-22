import {
  selfHostChecklistStepKeys,
  selfHostStepAnchorId,
  selfHostStepNumbers,
} from "@/features/self-host/lib/sections";
import { useGuideStepFlow } from "@/hooks/use-guide-step-flow";
import { SELF_HOST_COMPLETION_ANCHOR } from "@/lib/constants/self-host";
import type { GuideResumeTarget } from "@/lib/interfaces/guide";
import type { SelfHostSection } from "@/lib/interfaces/self-host";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export function useSelfHostStepFlow(
  sections: readonly SelfHostSection[],
  checked: Record<string, boolean>,
  toggle: (key: string) => void,
) {
  const { t } = useTranslation("selfhost");
  const orderedStepKeys = useMemo(
    () => selfHostChecklistStepKeys(sections),
    [sections],
  );
  const stepNumbers = useMemo(() => selfHostStepNumbers(sections), [sections]);
  const stepFlow = useGuideStepFlow({
    orderedStepKeys,
    checked,
    toggle,
    stepAnchorId: selfHostStepAnchorId,
    completionAnchorId: SELF_HOST_COMPLETION_ANCHOR,
  });
  const { currentStepKey, doneCount } = stepFlow;

  const resume = useMemo<GuideResumeTarget | null>(() => {
    if (!currentStepKey || doneCount === 0) return null;
    const separatorIndex = currentStepKey.indexOf(".");
    const sectionKey = currentStepKey.slice(0, separatorIndex);
    const stepKey = currentStepKey.slice(separatorIndex + 1);
    return {
      anchorId: selfHostStepAnchorId(currentStepKey),
      number: stepNumbers[currentStepKey],
      title: t(`sections.${sectionKey}.steps.${stepKey}.title`),
    };
  }, [currentStepKey, doneCount, stepNumbers, t]);

  return {
    ...stepFlow,
    stepNumbers,
    resume,
    isComplete: orderedStepKeys.length > 0 && doneCount === orderedStepKeys.length,
  };
}
