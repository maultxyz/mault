import { useOrg } from "@/features/companies/api/use-organization";
import { orgProfileKeys, saveOrgStorefrontCatalog } from "@/features/org-profile/api/org-profile";
import { ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS } from "@/lib/constants/org-domains";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import {
  orgStorefrontCatalogFormSchema,
  type OrgDomainSettings,
  type OrgStorefrontCatalogFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

export function useOrgStorefrontCatalog(domains: OrgDomainSettings) {
  const { t } = useTranslation("org-profile");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const form = useForm<
    OrgStorefrontCatalogFormValues,
    unknown,
    z.output<typeof orgStorefrontCatalogFormSchema>
  >({
    resolver: zodResolver(orgStorefrontCatalogFormSchema),
    values: { shopCatalogGuid: domains.storefrontCatalogGuid ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  const save = form.handleSubmit(async ({ shopCatalogGuid }) => {
    try {
      const result = await saveOrgStorefrontCatalog(shopCatalogGuid);
      if (!result.success || !result.data) {
        toast.error(
          result.errorCode === "forbidden"
            ? t(ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS.forbidden)
            : t("domains.catalog.saveFailed"),
        );
        return;
      }
      const saved = result.data;
      queryClient.setQueryData<OrgDomainSettings | null>(orgProfileKeys.domains(orgId), saved);
      form.reset({ shopCatalogGuid: saved.storefrontCatalogGuid ?? "" }, DISCARD_RESET_OPTIONS);
      toast.success(t("domains.catalog.saved"));
    } catch {
      toast.error(t("domains.catalog.saveFailed"));
    }
  });

  return {
    control: form.control,
    save: () => void save(),
    isSaving: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  };
}
