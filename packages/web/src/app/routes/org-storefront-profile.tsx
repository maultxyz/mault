import { BareShareLinkPage } from "@/app/routes/bare-share-link";
import OrgStorefrontAppRedirect from "@/app/routes/org-storefront-app-redirect";
import { OrgProfilePageContent } from "@/features/org-profile/components/org-profile-page-content";
import { IS_ORG_SUBDOMAIN_HOST, ORG_PROFILES_ORIGIN } from "@/lib/constants/org-domains";
import { ORG_PROFILE_ROUTE_SEGMENT_PARAM } from "@/lib/constants/org-profile";
import { publicQueryClient } from "@/lib/query-client";
import { bareShareLinkGuid, parseOrgProfileHandleFromPath } from "@magic-vault/shared";
import { QueryClientProvider } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

export default function OrgStorefrontProfilePage() {
  const params = useParams();
  const segment = params[ORG_PROFILE_ROUTE_SEGMENT_PARAM] ?? "";
  const linkGuid = bareShareLinkGuid(`/${segment}`);
  if (linkGuid) return <BareShareLinkPage linkGuid={linkGuid} />;
  const handle = parseOrgProfileHandleFromPath(segment);
  if (!handle) return <OrgStorefrontAppRedirect />;
  if (IS_ORG_SUBDOMAIN_HOST) return <OrgStorefrontAppRedirect origin={ORG_PROFILES_ORIGIN} />;
  return (
    <QueryClientProvider client={publicQueryClient}>
      <OrgProfilePageContent handle={handle} />
    </QueryClientProvider>
  );
}
