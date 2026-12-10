import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import type { z } from "zod";
import {
  orgCustomDomainFormSchema,
  type OrgCustomDomainFormValues,
  type OrgCustomDomainResult,
  type OrgDomainSettings,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  addOrgCustomDomain,
  checkOrgCustomDomain,
  orgDomainSettingsQueryOptions,
  removeOrgCustomDomain,
} from "@/features/org-profile/api/org-profile";
import { useActiveOrg } from "@/hooks/use-org";

export function useOrgCustomDomain() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const queryKey = orgDomainSettingsQueryOptions(org?.id ?? null).queryKey;
  const form = useForm<OrgCustomDomainFormValues, unknown, z.output<typeof orgCustomDomainFormSchema>>({
    resolver: zodResolver(orgCustomDomainFormSchema),
    defaultValues: { hostname: "" },
  });

  const applyResult = (result: OrgCustomDomainResult): boolean => {
    if (result.success && result.data) {
      queryClient.setQueryData<OrgDomainSettings | null>(queryKey, result.data);
      return true;
    }
    const errorCode = result.errorCode ?? "providerFailed";
    const message = t(`settings.orgProfile.domains.errors.${errorCode}`);
    if (errorCode === "taken" || errorCode === "invalid") {
      form.setError("hostname", { type: "server", message });
    } else {
      showToast({ tone: "destructive", message });
    }
    return false;
  };

  const runAndApply = async (request: () => Promise<OrgCustomDomainResult>): Promise<boolean> => {
    try {
      return applyResult(await request());
    } catch {
      showToast({ tone: "destructive", message: t("settings.orgProfile.domains.errors.providerFailed") });
      return false;
    }
  };

  const add = form.handleSubmit(async ({ hostname }) => {
    if (await runAndApply(() => addOrgCustomDomain(hostname))) {
      form.reset({ hostname: "" });
      AccessibilityInfo.announceForAccessibility(t("settings.orgProfile.domains.custom.added"));
    }
  });

  const check = useMutation({
    mutationFn: (guid: string) => runAndApply(() => checkOrgCustomDomain(guid)),
  });

  const remove = useMutation({
    mutationFn: (guid: string) => runAndApply(() => removeOrgCustomDomain(guid)),
    onSuccess: (removed) => {
      if (removed) showToast({ tone: "success", message: t("settings.orgProfile.domains.custom.removed") });
    },
  });

  return {
    control: form.control,
    add: () => void add(),
    isAdding: form.formState.isSubmitting,
    check: (guid: string) => check.mutate(guid),
    checkingGuid: check.isPending ? check.variables : null,
    remove: (guid: string) => remove.mutate(guid),
    removingGuid: remove.isPending ? remove.variables : null,
  };
}
