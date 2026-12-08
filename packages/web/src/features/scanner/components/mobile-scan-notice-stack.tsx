import { MOBILE_SCAN_NOTICE_VISIBLE_LIMIT, MOBILE_SCAN_TEXT_ROW_CLASS } from "@/lib/constants/scanner";
import type { MobileScanNoticeStackProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function MobileScanNoticeStack({ notices }: MobileScanNoticeStackProps) {
  const { t } = useTranslation("scanner");
  const [isExpanded, setIsExpanded] = useState(false);
  if (notices.length === 0) return null;
  const hiddenCount = Math.max(0, notices.length - MOBILE_SCAN_NOTICE_VISIBLE_LIMIT);
  const visibleNotices = isExpanded
    ? notices
    : notices.slice(0, MOBILE_SCAN_NOTICE_VISIBLE_LIMIT);
  return (
    <div className="flex flex-col gap-2">
      {visibleNotices.map((notice) => (
        <div key={notice.key}>{notice.element}</div>
      ))}
      {hiddenCount > 0 && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((expanded) => !expanded)}
          className={cn(MOBILE_SCAN_TEXT_ROW_CLASS, "min-h-11 text-xs font-semibold")}
        >
          {isExpanded
            ? t("mobileScan.notices.showFewer")
            : t("mobileScan.notices.more", { count: hiddenCount })}
        </button>
      )}
    </div>
  );
}
