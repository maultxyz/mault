import type { ConditionMultipliers, PriceSource } from "@magic-vault/shared";
import type { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";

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
  onChange: (value: ConditionMultipliers) => void;
}

export interface PriceSourceToggleProps {
  value: PriceSource;
  disabled?: boolean;
  onChange: (priceSource: PriceSource) => void;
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
