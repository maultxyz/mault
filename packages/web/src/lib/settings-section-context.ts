import type {
  SettingsSectionHeadingLevel,
  SettingsSectionLayout,
} from "@/lib/interfaces/settings-section";
import type { SettingsSearchTarget } from "@/lib/interfaces/settings-search";
import { createContext } from "react";

export const SettingsSectionLayoutContext =
  createContext<SettingsSectionLayout>("card");

export const SettingsSectionHeadingLevelContext =
  createContext<SettingsSectionHeadingLevel>(2);

export const SettingsTabSlotContext = createContext<HTMLElement | null | undefined>(undefined);

export const ActiveSettingsGroupContext = createContext<string | null>(null);

export const SettingsSearchTargetContext = createContext<SettingsSearchTarget | null>(null);
