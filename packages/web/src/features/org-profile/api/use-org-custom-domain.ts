import { useOrg } from "@/features/companies/api/use-organization";
import {
  addOrgCustomDomain,
  checkOrgCustomDomain,
  orgProfileKeys,
  removeOrgCustomDomain,
} from "@/features/org-profile/api/org-profile";
import { ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS } from "@/lib/constants/org-domains";
import { toast } from "@/lib/toast";
import {
  orgCustomDomainFormSchema,
  type OrgCustomDomainFormValues,
  type OrgCustomDomainResult,
  type OrgDomainSettings,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { z } from "zod";

export function useOrgCustomDomain() {
  const { t } = useTranslation("org-profile");
  const queryClient = useQueryClient();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const form = useForm<OrgCustomDomainFormValues, unknown, z.output<typeof orgCustomDomainFormSchema>>({
    resolver: zodResolver(orgCustomDomainFormSchema),
    defaultValues: { hostname: "" },
  });

  const applyResult = (result: OrgCustomDomainResult): boolean => {
    if (result.success && result.data) {
      queryClient.setQueryData<OrgDomainSettings | null>(orgProfileKeys.domains(orgId), result.data);
      return true;
    }
    const errorCode = result.errorCode ?? "providerFailed";
    if (errorCode === "taken" || errorCode === "invalid") {
      form.setError(
        "hostname",
        { message: t(ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS[errorCode]) },
        { shouldFocus: true },
      );
    } else {
      toast.error(t(ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS[errorCode]));
    }
    return false;
  };

  const runAndApply = async (request: () => Promise<OrgCustomDomainResult>): Promise<boolean> => {
    try {
      return applyResult(await request());
    } catch {
      toast.error(t(ORG_CUSTOM_DOMAIN_ERROR_TEXT_KEYS.providerFailed));
      return false;
    }
  };

  const add = form.handleSubmit(async ({ hostname }) => {
    if (await runAndApply(() => addOrgCustomDomain(hostname))) {
      form.reset({ hostname: "" });
      toast.success(t("domains.custom.added"));
    }
  });

  const check = useMutation({
    mutationFn: (guid: string) => runAndApply(() => checkOrgCustomDomain(guid)),
  });

  const remove = useMutation({
    mutationFn: (guid: string) => runAndApply(() => removeOrgCustomDomain(guid)),
    onSuccess: (removed) => {
      if (removed) toast.success(t("domains.custom.removed"));
    },
  });

  return {
    form,
    add: () => void add(),
    isAdding: form.formState.isSubmitting,
    check: (guid: string) => check.mutate(guid),
    checkingGuid: check.isPending ? check.variables : null,
    remove: (guid: string) => remove.mutateAsync(guid),
    removingGuid: remove.isPending ? remove.variables : null,
  };
}
