import { useOrg } from "@/features/companies/api/use-organization";
import { useImpersonation } from "@/hooks/use-impersonation";
import { neon } from "@/lib/auth/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { CheckoutRequest } from "@/lib/interfaces/billing";
import { toast } from "@/lib/toast";
import {
  billingQueryOptions,
  createCheckoutSession,
  createPortalSession,
} from "./billing";

export function useBilling() {
  const { t } = useTranslation("billing");
  const { activeOrg } = useOrg();
  const { data: activeMember } = neon.auth.useActiveMember();
  const { isImpersonating, activeOrgRole } = useImpersonation();
  const orgRole = isImpersonating ? activeOrgRole : activeMember?.role;
  const canManage = orgRole === "owner" || orgRole === "admin";

  const { data, isLoading } = useQuery(billingQueryOptions(activeOrg?.id));

  const checkoutMutation = useMutation({
    mutationFn: createCheckoutSession,
    onSuccess: (result) => {
      if (result.data?.url) {
        window.location.href = result.data.url;
      } else {
        toast.error(result.message || t("checkoutError"));
      }
    },
    onError: () => toast.error(t("checkoutError")),
  });

  const portalMutation = useMutation({
    mutationFn: createPortalSession,
    onSuccess: (result) => {
      if (result.data?.url) {
        window.location.href = result.data.url;
      } else {
        toast.error(t("portalError"));
      }
    },
    onError: () => toast.error(t("portalError")),
  });

  return {
    billing: data ?? null,
    isLoading,
    canManage,
    startCheckout: (request: CheckoutRequest) =>
      checkoutMutation.mutate(request),
    isStartingCheckout: checkoutMutation.isPending,
    openPortal: () => portalMutation.mutate(),
    isOpeningPortal: portalMutation.isPending,
  };
}
