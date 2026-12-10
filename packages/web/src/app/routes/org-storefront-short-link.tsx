import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { shortLinkTargetQueryOptions } from "@/features/org-profile/api/org-storefront";
import { publicQueryClient } from "@/lib/query-client";
import { SHORT_LINK_NOT_FOUND_PATH } from "@magic-vault/shared";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Navigate, useParams } from "react-router-dom";

function OrgStorefrontShortLinkContent() {
  const { shortCode = "" } = useParams();
  const { data, isPending } = useQuery(shortLinkTargetQueryOptions(shortCode));
  if (isPending) return <RouteLoadingFallback />;
  return <Navigate to={data?.path ?? SHORT_LINK_NOT_FOUND_PATH} replace />;
}

export default function OrgStorefrontShortLinkPage() {
  return (
    <QueryClientProvider client={publicQueryClient}>
      <OrgStorefrontShortLinkContent />
    </QueryClientProvider>
  );
}
