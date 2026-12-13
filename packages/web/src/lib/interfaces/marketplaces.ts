import type {
  MarketplaceActivity,
  MarketplaceSettingsFormValues,
  MarketplaceStatus,
} from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface MarketplaceSectionProps {
  status: MarketplaceStatus;
  control: Control<MarketplaceSettingsFormValues>;
  canManage: boolean;
  disabled: boolean;
}

export interface MarketplaceStockChangesProps {
  status: MarketplaceStatus;
  canManage: boolean;
}

export interface MarketplaceActivityTextProps {
  activity: MarketplaceActivity | undefined;
}
