import OrgStorefrontAppRedirect from "@/app/routes/org-storefront-app-redirect";
import { OrgProfilePageContent } from "@/features/org-profile/components/org-profile-page-content";
import { IS_ORG_SUBDOMAIN_HOST } from "@/lib/constants/org-domains";
import { ORG_PROFILE_ROUTE_SEGMENT_PARAM } from "@/lib/constants/org-profile";
import { publicQueryClient } from "@/lib/query-client";
import { parseOrgProfileHandleFromPath } from "@magic-vault/shared";
import { QueryClientProvider } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

export default function OrgStorefrontProfilePage() {
  const params = useParams();
  const handle = parseOrgProfileHandleFromPath(params[ORG_PROFILE_ROUTE_SEGMENT_PARAM] ?? "");
  if (!handle || IS_ORG_SUBDOMAIN_HOST) return <OrgStorefrontAppRedirect />;
  return (
    <QueryClientProvider client={publicQueryClient}>
      <OrgProfilePageContent handle={handle} />
    </QueryClientProvider>
  );
}
