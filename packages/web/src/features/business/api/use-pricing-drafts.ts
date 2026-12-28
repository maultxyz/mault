import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import type { InvalidPricingField, PricingDrafts } from "@/lib/interfaces/business";
import { toast } from "@/lib/toast";
import { useTranslation } from "react-i18next";

export function usePricingDrafts(): PricingDrafts {
  const { t } = useTranslation("common");
  const orgDraft = useOrgSettingsDraft();
  const businessDraft = useBusinessSettingsDraft();
  const findInvalidField = async (): Promise<InvalidPricingField | null> => {
    const orgPath = orgDraft.isDirty ? await orgDraft.findInvalidField() : null;
    if (orgPath !== null) return { draft: "org", path: orgPath };
    const businessPath = businessDraft.isDirty ? await businessDraft.findInvalidField() : null;
    return businessPath === null ? null : { draft: "business", path: businessPath };
  };
  return {
    orgDraft,
    businessDraft,
    isDirty: orgDraft.isDirty || businessDraft.isDirty,
    isSaving: orgDraft.isSaving || businessDraft.isSaving,
    save: async () => {
      const invalidField = await findInvalidField();
      if (invalidField) {
        toast.error(t("validation.fixHighlighted"));
        return invalidField;
      }
      if (orgDraft.isDirty) orgDraft.save();
      if (businessDraft.isDirty) businessDraft.save();
      return null;
    },
    discard: () => {
      orgDraft.discard();
      businessDraft.discard();
    },
  };
}
