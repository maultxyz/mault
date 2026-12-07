import { usePublicPageRootClass } from "@/hooks/use-public-page-root-class";
import { Outlet } from "react-router-dom";

export function PublicPageLayout() {
  usePublicPageRootClass();
  return <Outlet />;
}
