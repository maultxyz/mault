import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { BackgroundTasksList } from "@/features/bulk-jobs/components/background-tasks-list";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_ACCOUNT_PATH, MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export default function BackgroundTasksPage() {
  const { t } = useTranslation("common");
  const isMobile = useIsMobile();
  const title = t("bulkJobs.page.title");
  const description = t("bulkJobs.page.description");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isMobile && (
        <MobilePageHeader title={title} subtitle={description} backTo={MOBILE_ACCOUNT_PATH} />
      )}
      <div className={cn("min-h-0 w-full flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
        {!isMobile && <PageHeader title={title} description={description} maxWidthClassName="max-w-2xl" />}
        <div className="mx-auto flex w-full max-w-2xl flex-col p-4 md:px-3 md:py-2">
          <BackgroundTasksList />
        </div>
      </div>
    </div>
  );
}
