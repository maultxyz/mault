import { PUBLIC_PAGE_ROOT_CLASS } from "@/lib/constants/public-cards";
import { useLayoutEffect } from "react";

export function usePublicPageRootClass() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add(PUBLIC_PAGE_ROOT_CLASS);
    return () => root.classList.remove(PUBLIC_PAGE_ROOT_CLASS);
  }, []);
}
