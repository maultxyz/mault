import { REPORT_ISSUE_URL } from "@/lib/constants/links";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import type { SiteFooterLink } from "@/lib/interfaces/site-footer";

export const SITE_FOOTER_LINK_CLASS = "transition-colors hover:text-foreground";

export const SITE_FOOTER_LINKS: readonly SiteFooterLink[] = [
  { labelKey: "publicNav.pages.features", to: MARKETING_PAGE_PATHS.features },
  { labelKey: "publicNav.pages.build", to: MARKETING_PAGE_PATHS.build },
  { labelKey: "footer.openSource", to: "/#open-source" },
  { labelKey: "footer.reportIssue", href: REPORT_ISSUE_URL },
  { labelKey: "footer.privacy", to: MARKETING_PAGE_PATHS.privacy },
  { labelKey: "footer.terms", to: MARKETING_PAGE_PATHS.terms },
];
