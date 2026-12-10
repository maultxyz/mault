import { RouteLoadingFallback } from "@/components/route-loading-fallback";
import { ORG_DOMAINS_APP_ORIGIN } from "@/lib/constants/org-domains";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function OrgStorefrontAppRedirect() {
  const location = useLocation();
  useEffect(() => {
    if (!ORG_DOMAINS_APP_ORIGIN) return;
    window.location.replace(
      `${ORG_DOMAINS_APP_ORIGIN}${location.pathname}${location.search}${location.hash}`,
    );
  }, [location]);
  return <RouteLoadingFallback />;
}
