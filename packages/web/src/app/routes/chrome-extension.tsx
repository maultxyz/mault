import { ChromeExtensionFeatures } from "@/features/chrome-extension/components/features";
import { ChromeExtensionHero } from "@/features/chrome-extension/components/hero";
import { ChromeExtensionHowItWorks } from "@/features/chrome-extension/components/how-it-works";
import { GuideFooter } from "@/components/guide-footer";
import { PublicBackdrop } from "@/components/public-backdrop";
import { PublicNav } from "@/components/public-nav";
import { usePageMeta } from "@/hooks/use-page-meta";
import { MAIN_CONTENT_ID } from "@/lib/constants/a11y";
import { MARKETING_PAGE_PATHS } from "@/lib/constants/marketing-pages";
import { useTranslation } from "react-i18next";

export default function ChromeExtensionPage() {
  const { t } = useTranslation("chromeExtension");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: MARKETING_PAGE_PATHS.chromeExtension,
  });

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-background text-foreground">
      <PublicBackdrop />
      <PublicNav />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
        <ChromeExtensionHero />
        <ChromeExtensionFeatures />
        <ChromeExtensionHowItWorks />
      </main>
      <GuideFooter showSignInLink />
    </div>
  );
}
