import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import type { z } from "zod";
import {
  orgSubdomainFormSchema,
  type OrgDomainSettings,
  type OrgSubdomainFormValues,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  orgDomainSettingsQueryOptions,
  orgProfileQueryOptions,
  saveOrgSubdomain,
} from "@/features/org-profile/api/org-profile";
import { useActiveOrg } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export function useOrgSubdomain(domains: OrgDomainSettings) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const orgId = org?.id ?? null;
  const form = useForm<OrgSubdomainFormValues, unknown, z.output<typeof orgSubdomainFormSchema>>({
    resolver: zodResolver(orgSubdomainFormSchema),
    values: { subdomain: domains.subdomain ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  const showFailure = (message: string) => showToast({ tone: "destructive", message });

  const save = form.handleSubmit(async ({ subdomain }) => {
    try {
      const result = await saveOrgSubdomain(subdomain);
      if (!result.success || !result.data) {
        if (result.errorCode === "taken") {
          form.setError("subdomain", {
            type: "server",
            message: t("settings.orgProfile.domains.subdomain.taken"),
          });
        } else if (result.errorCode === "forbidden") {
          showFailure(t("settings.orgProfile.domains.errors.forbidden"));
        } else {
          showFailure(t("settings.orgProfile.domains.subdomain.saveFailed"));
        }
        return;
      }
      const saved = result.data;
      queryClient.setQueryData<OrgDomainSettings | null>(
        orgDomainSettingsQueryOptions(orgId).queryKey,
        saved,
      );
      void queryClient.invalidateQueries({ queryKey: orgProfileQueryOptions(orgId).queryKey });
      form.reset({ subdomain: saved.subdomain ?? "" }, DISCARD_RESET_OPTIONS);
      AccessibilityInfo.announceForAccessibility(t("settings.orgProfile.domains.subdomain.saved"));
      showToast({ tone: "success", message: t("settings.orgProfile.domains.subdomain.saved") });
    } catch {
      showFailure(t("settings.orgProfile.domains.subdomain.saveFailed"));
    }
  });

  return {
    control: form.control,
    save: () => void save(),
    isSaving: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  };
}
