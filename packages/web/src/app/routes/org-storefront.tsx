import OrgStorefrontAppRedirect from "@/app/routes/org-storefront-app-redirect";
import { ShopCatalogPageContent } from "@/features/business/components/shop-catalog-page-content";
import { orgStorefrontQueryOptions } from "@/features/org-profile/api/org-storefront";
import { OrgStorefrontComingSoon } from "@/features/org-profile/components/org-storefront-coming-soon";
import { OrgProfilePageContent } from "@/features/org-profile/components/org-profile-page-content";
import { PublicOrgProfileSkeleton } from "@/features/org-profile/components/public-org-profile-skeleton";
import { isPublicCardsUnavailableError } from "@/features/public-cards/api/public-cards";
import { ShareLinkStatusScreen } from "@/features/public-cards/components/share-link-status-screen";
import { IS_ORG_SUBDOMAIN_HOST } from "@/lib/constants/org-domains";
import { publicQueryClient } from "@/lib/query-client";
import { normalizeHostname, orgProfilePath } from "@magic-vault/shared";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

function OrgStorefrontContent() {
  const { t } = useTranslation("org-profile");
  const { data, isPending, error, refetch } = useQuery(
    orgStorefrontQueryOptions(normalizeHostname(window.location.hostname)),
  );
  if (isPending) return <PublicOrgProfileSkeleton />;
  if (!data) {
    return (
      <ShareLinkStatusScreen
        status={isPublicCardsUnavailableError(error) ? "failed" : "invalid"}
        invalidTitle={t("public.notFoundTitle")}
        invalidDescription={t("public.notFoundDescription")}
        onRetry={() => void refetch()}
      />
    );
  }
  if (data.shopCatalogGuid) return <ShopCatalogPageContent catalogGuid={data.shopCatalogGuid} />;
  if (data.handle && IS_ORG_SUBDOMAIN_HOST) {
    return <OrgStorefrontAppRedirect pathname={orgProfilePath(data.handle)} />;
  }
  if (data.handle) return <OrgProfilePageContent handle={data.handle} />;
  return <OrgStorefrontComingSoon name={data.name} />;
}

export default function OrgStorefrontPage() {
  return (
    <QueryClientProvider client={publicQueryClient}>
      <OrgStorefrontContent />
    </QueryClientProvider>
  );
}
