import {
  SELF_HOST_COMMAND_GROUPS,
  SELF_HOST_SECTIONS,
} from "@/lib/constants/self-host";
import type {
  SelfHostCommandGroup,
  SelfHostCondition,
  SelfHostSection,
  SelfHostSetupState,
  SelfHostStep,
} from "@/lib/interfaces/self-host";

function matches(
  when: SelfHostCondition | undefined,
  setup: SelfHostSetupState,
): boolean {
  if (!when) return true;
  return (
    (!when.host ||
      (Array.isArray(when.host)
        ? when.host.includes(setup.host)
        : when.host === setup.host)) &&
    (!when.auth || when.auth === setup.auth) &&
    (!when.sorter || when.sorter === setup.sorter) &&
    (!when.board || when.board === setup.board)
  );
}

export function visibleSelfHostSections(
  setup: SelfHostSetupState,
): SelfHostSection[] {
  return SELF_HOST_SECTIONS.filter((section) => matches(section.when, setup))
    .map((section) => ({
      ...section,
      steps: section.steps.filter((step) => matches(step.when, setup)),
    }))
    .filter((section) => section.steps.length > 0);
}

export function selfHostStepKey(sectionKey: string, stepKey: string): string {
  return `${sectionKey}.${stepKey}`;
}

export function selfHostStepAnchorId(stepKey: string): string {
  return `step-${stepKey}`;
}

export function selfHostChecklistSteps(section: SelfHostSection): SelfHostStep[] {
  if (section.kind === "prerequisites") return [];
  return section.steps.filter((step) => step.kind !== "info");
}

export function selfHostChecklistStepKeys(
  sections: readonly SelfHostSection[],
): string[] {
  return sections.flatMap((section) =>
    selfHostChecklistSteps(section).map((step) =>
      selfHostStepKey(section.key, step.key),
    ),
  );
}

export function visibleSelfHostCommandGroups(
  setup: SelfHostSetupState,
): SelfHostCommandGroup[] {
  return SELF_HOST_COMMAND_GROUPS.filter((group) => matches(group.when, setup))
    .map((group) => ({
      ...group,
      commands: group.commands.filter((command) =>
        matches(command.when, setup),
      ),
    }))
    .filter((group) => group.commands.length > 0);
}

export function selfHostStepNumbers(
  sections: readonly SelfHostSection[],
): Record<string, string> {
  const numbers: Record<string, string> = {};
  sections.forEach((section, sectionIndex) => {
    const sectionNumber = String(sectionIndex + 2).padStart(2, "0");
    selfHostChecklistSteps(section).forEach((step, stepIndex) => {
      numbers[selfHostStepKey(section.key, step.key)] =
        `${sectionNumber}.${String(stepIndex + 1).padStart(2, "0")}`;
    });
  });
  return numbers;
}
