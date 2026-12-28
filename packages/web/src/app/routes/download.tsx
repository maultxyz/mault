import { MarketingClosingPanel } from "@/components/marketing-closing-panel";
import { DownloadButtons } from "@/features/download/components/download-buttons";
import { DownloadFeatures } from "@/features/download/components/features";
import { DownloadHero } from "@/features/download/components/hero";
import { DownloadInstall } from "@/features/download/components/install";
import { DownloadPlatforms } from "@/features/download/components/platforms";
import { MarketingPage } from "@/components/marketing-page";
import { usePageMeta } from "@/hooks/use-page-meta";
import { DOWNLOAD_PATH } from "@/lib/constants/download";
import { useTranslation } from "react-i18next";

export default function DownloadPage() {
  const { t } = useTranslation("download");
  usePageMeta({
    title: t("meta.title"),
    description: t("meta.description"),
    path: DOWNLOAD_PATH,
  });

  return (
    <MarketingPage>
      <DownloadHero />
      <DownloadFeatures />
      <DownloadPlatforms />
      <DownloadInstall />
      <MarketingClosingPanel heading={t("closing.heading")} subtitle={t("closing.subtitle")}>
        <DownloadButtons />
      </MarketingClosingPanel>
    </MarketingPage>
  );
}
