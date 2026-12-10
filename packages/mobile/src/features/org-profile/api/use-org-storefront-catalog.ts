import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import type { z } from "zod";
import {
  orgStorefrontCatalogFormSchema,
  type OrgDomainSettings,
  type OrgStorefrontCatalogFormValues,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  orgDomainSettingsQueryOptions,
  saveOrgStorefrontCatalog,
} from "@/features/org-profile/api/org-profile";
import { useActiveOrg } from "@/hooks/use-org";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export function useOrgStorefrontCatalog(domains: OrgDomainSettings) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const queryKey = orgDomainSettingsQueryOptions(org?.id ?? null).queryKey;
  const form = useForm<
    OrgStorefrontCatalogFormValues,
    unknown,
    z.output<typeof orgStorefrontCatalogFormSchema>
  >({
    resolver: zodResolver(orgStorefrontCatalogFormSchema),
    values: { shopCatalogGuid: domains.storefrontCatalogGuid ?? "" },
    resetOptions: { keepDirtyValues: true },
  });

  const showSaveFailure = (isForbidden: boolean) =>
    showToast({
      tone: "destructive",
      message: isForbidden
        ? t("settings.orgProfile.domains.errors.forbidden")
        : t("settings.orgProfile.domains.catalog.saveFailed"),
    });

  const save = form.handleSubmit(async ({ shopCatalogGuid }) => {
    try {
      const result = await saveOrgStorefrontCatalog(shopCatalogGuid);
      if (!result.success || !result.data) {
        showSaveFailure(result.errorCode === "forbidden");
        return;
      }
      const saved = result.data;
      queryClient.setQueryData<OrgDomainSettings | null>(queryKey, saved);
      form.reset({ shopCatalogGuid: saved.storefrontCatalogGuid ?? "" }, DISCARD_RESET_OPTIONS);
      AccessibilityInfo.announceForAccessibility(t("settings.orgProfile.domains.catalog.saved"));
      showToast({ tone: "success", message: t("settings.orgProfile.domains.catalog.saved") });
    } catch {
      showSaveFailure(false);
    }
  });

  return {
    control: form.control,
    save: () => void save(),
    isSaving: form.formState.isSubmitting,
    isDirty: form.formState.isDirty,
  };
}
