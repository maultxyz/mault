import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import type { PricingDrafts } from "@/lib/interfaces/business";

export function usePricingDrafts(): PricingDrafts {
  const orgDraft = useOrgSettingsDraft();
  const businessDraft = useBusinessSettingsDraft();
  return {
    orgDraft,
    businessDraft,
    isDirty: orgDraft.isDirty || businessDraft.isDirty,
    isSaving: orgDraft.isSaving || businessDraft.isSaving,
    save: () => {
      if (orgDraft.isDirty) orgDraft.save();
      if (businessDraft.isDirty) businessDraft.save();
    },
    discard: () => {
      orgDraft.discard();
      businessDraft.discard();
    },
  };
}
