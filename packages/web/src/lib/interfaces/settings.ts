import type {
  ConditionMultipliers,
  ConditionScale,
  OrgSettingsDraftFormValues,
  PriceSource,
} from "@magic-vault/shared";
import type { ReactNode } from "react";
import type { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import type { REGROUPED_SETTINGS_REDIRECTS } from "@/lib/constants/settings";

export interface PrimaryColorPickerProps {
  value: string | null;
  savedValue: string | null;
  onChange: (primaryColor: string | null) => void;
}

export interface ScannerLayoutToggleProps {
  value: "horizontal" | "vertical";
  onChange: (scannerLayout: "horizontal" | "vertical") => void;
}

export interface ConditionMultipliersSettingProps {
  value: ConditionMultipliers;
  disabled?: boolean;
  errors?: Array<{ message?: string } | undefined>;
  layout?: "list" | "row";
  conditionScale?: ConditionScale;
  onChange: (value: ConditionMultipliers) => void;
}

export interface PriceSourceToggleProps {
  value: PriceSource;
  disabled?: boolean;
  onChange: (priceSource: PriceSource) => void;
}

export interface ConditionScaleToggleProps {
  value: ConditionScale;
  disabled?: boolean;
  onChange: (conditionScale: ConditionScale) => void;
}

export interface CorrectionAutoCloseSettingProps {
  value: number | null;
  disabled?: boolean;
  onChange: (seconds: number | null) => void;
}

export interface MarketPricingSectionsProps {
  draft: ReturnType<typeof useOrgSettingsDraft>;
}

export interface ScanningSettingsHintProps {
  onNavigate: () => void;
}

export type OrgSettingsDraft = ReturnType<typeof useOrgSettingsDraft>;

export type OrgSettingsDraftSwitchName = {
  [Key in keyof OrgSettingsDraftFormValues]: OrgSettingsDraftFormValues[Key] extends boolean ? Key : never;
}[keyof OrgSettingsDraftFormValues];

export interface OrgSettingsDraftSectionProps {
  draft: OrgSettingsDraft;
}

export interface OrgSettingSwitchSectionProps extends OrgSettingsDraftSectionProps {
  name: OrgSettingsDraftSwitchName;
  heading: ReactNode;
  description?: ReactNode;
  toggleLabel: string;
  isManagersOnly?: boolean;
}

export interface ScanningSettingsVisibility {
  showsTiming: boolean;
  showsFoilLightingCheck: boolean;
  showsSorterLeds: boolean;
  showsFullResolutionPhotos: boolean;
  showsCorrectionConfirmation: boolean;
  showsControlCards: boolean;
  showsSecondAttempt: boolean;
}

export interface RegroupedSettingsRouteProps {
  legacyPath: keyof typeof REGROUPED_SETTINGS_REDIRECTS;
  children: ReactNode;
}
