import { useOrg } from "@/features/companies/api/use-organization";
import { orgProfileKeys, saveOrgSubdomain } from "@/features/org-profile/api/org-profile";
import { ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS } from "@/lib/constants/org-domains";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { toast } from "@/lib/toast";
import {
  orgSubdomainFormSchema,
  type OrgDomainSettings,
  type OrgSubdomainFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

export function useOrgSubdomain(domains: OrgDomainSettings) {
  const { t } = useTranslation("org-profile");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const form = useForm<OrgSubdomainFormValues, unknown, z.output<typeof orgSubdomainFormSchema>>({
    resolver: zodResolver(orgSubdomainFormSchema),
    values: { subdomain: domains.subdomain ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  const save = form.handleSubmit(async ({ subdomain }) => {
    try {
      const result = await saveOrgSubdomain(subdomain);
      if (!result.success || !result.data) {
        if (result.errorCode === "taken") {
          form.setError("subdomain", { message: t("domains.subdomain.taken") }, { shouldFocus: true });
        } else if (result.errorCode === "forbidden") {
          toast.error(t(ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS.forbidden));
        } else {
          toast.error(t("domains.subdomain.saveFailed"));
        }
        return;
      }
      const saved = result.data;
      queryClient.setQueryData<OrgDomainSettings | null>(orgProfileKeys.domains(orgId), saved);
      void queryClient.invalidateQueries({ queryKey: orgProfileKeys.settings(orgId) });
      form.reset({ subdomain: saved.subdomain ?? "" }, DISCARD_RESET_OPTIONS);
      toast.success(t("domains.subdomain.saved"));
    } catch {
      toast.error(t("domains.subdomain.saveFailed"));
    }
  });

  return {
    form,
    save: () => void save(),
    isSaving: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  };
}
