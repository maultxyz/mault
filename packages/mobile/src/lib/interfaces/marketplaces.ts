import type {
  MarketplaceSettingsFormValues,
  MarketplaceStatus,
  MarketplaceStatusList,
} from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface MarketplaceSettingsDraft {
  control: Control<MarketplaceSettingsFormValues>;
  status: MarketplaceStatusList | null;
  isUnavailable: boolean;
  isLoading: boolean;
  isLoadError: boolean;
  isRetryingLoad: boolean;
  retryLoad: () => void;
  refresh: () => Promise<unknown>;
  isDirty: boolean;
  isSaving: boolean;
  saveError: boolean;
  save: () => void;
  discard: () => void;
}

export interface MarketplaceSettingsSectionProps {
  status: MarketplaceStatus;
  control: Control<MarketplaceSettingsFormValues>;
  canManage: boolean;
  disabled: boolean;
}

export interface MarketplaceStockChangesProps {
  status: MarketplaceStatus;
  canManage: boolean;
}
