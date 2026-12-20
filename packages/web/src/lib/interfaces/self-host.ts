import type { Icon } from "@tabler/icons-react";

export type SelfHostHost = "linked" | "compose" | "coolify" | "pi";

export type SelfHostAuth = "local" | "neon";

export type SelfHostSorter = "usb" | "gpio";

export type SelfHostBoard = "raspberry-pi" | "orange-pi-zero4";

export interface SelfHostSetupState {
  host: SelfHostHost;
  auth: SelfHostAuth;
  sorter: SelfHostSorter;
  board: SelfHostBoard;
}

export interface SelfHostSetupValue extends SelfHostSetupState {
  updateSetup: (patch: Partial<SelfHostSetupState>) => void;
}

export interface SelfHostCondition {
  host?: SelfHostHost | readonly SelfHostHost[];
  auth?: SelfHostAuth;
  sorter?: SelfHostSorter;
  board?: SelfHostBoard;
}

export type SelfHostStepKind = "action" | "info";

export type SelfHostSectionKind = "checklist" | "prerequisites";

export interface SelfHostStep {
  key: string;
  code?: string;
  hasNote?: boolean;
  hasExpectedResult?: boolean;
  hasTroubleshooting?: boolean;
  kind?: SelfHostStepKind;
  when?: SelfHostCondition;
}

export interface SelfHostSection {
  key: string;
  steps: SelfHostStep[];
  kind?: SelfHostSectionKind;
  when?: SelfHostCondition;
}

export interface SelfHostStepExtrasProps {
  sectionKey: string;
  step: SelfHostStep;
}

export interface SelfHostOption<T extends string> {
  value: T;
  icon: Icon;
}

export interface SelfHostSectionProps {
  section: SelfHostSection;
  step: string;
  checked: Record<string, boolean>;
  toggle: (key: string) => void;
  stepNumbers: Record<string, string>;
  currentStepKey: string | null;
  onCompleteAndAdvance: (key: string) => void;
}

export interface SelfHostCommand {
  key: string;
  command: string;
  when?: SelfHostCondition;
}

export interface SelfHostCommandGroup {
  key: string;
  commands: SelfHostCommand[];
  when?: SelfHostCondition;
}

export type SelfHostCommandReferenceCopy = "board" | "cli";

export interface SelfHostCommandReferenceProps {
  groups: SelfHostCommandGroup[];
  copyKey: SelfHostCommandReferenceCopy;
  step: string;
}
