import { useEffect } from "react";
import { DOCUMENT_TITLE_BASE } from "@/lib/constants/scanner";

export function useDocumentTitle(title: string | null | undefined) {
  useEffect(() => {
    if (!title) return;
    const previousTitle = document.title;
    document.title = `${title} · ${DOCUMENT_TITLE_BASE}`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
