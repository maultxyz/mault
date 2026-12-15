import type {
  SettingsSectionHeadingLevel,
  SettingsSectionLayout,
} from "@/lib/interfaces/settings-section";
import { createContext } from "react";

export const SettingsSectionLayoutContext =
  createContext<SettingsSectionLayout>("card");

export const SettingsSectionHeadingLevelContext =
  createContext<SettingsSectionHeadingLevel>(2);
