import { BareShareLinkPage } from "@/app/routes/bare-share-link";
import NotFoundPage from "@/app/routes/not-found";
import { OrgProfilePageContent } from "@/features/org-profile/components/org-profile-page-content";
import { ORG_PROFILE_ROUTE_SEGMENT_PARAM } from "@/lib/constants/org-profile";
import { publicQueryClient } from "@/lib/query-client";
import { bareShareLinkGuid, parseOrgProfileHandleFromPath } from "@magic-vault/shared";
import { QueryClientProvider } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

export default function OrgProfilePage() {
  const params = useParams();
  const segment = params[ORG_PROFILE_ROUTE_SEGMENT_PARAM] ?? "";
  const linkGuid = bareShareLinkGuid(`/${segment}`);
  if (linkGuid) return <BareShareLinkPage linkGuid={linkGuid} />;
  const handle = parseOrgProfileHandleFromPath(segment);
  if (!handle) return <NotFoundPage />;
  return (
    <QueryClientProvider client={publicQueryClient}>
      <OrgProfilePageContent handle={handle} />
    </QueryClientProvider>
  );
}
