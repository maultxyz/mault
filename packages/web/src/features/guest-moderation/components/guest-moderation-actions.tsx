import { Button } from "@/components/ui/button";
import { useGuestBlock } from "@/features/guest-moderation/api/guest-moderation";
import { GuestReportDialog } from "@/features/guest-moderation/components/guest-report-dialog";
import type { GuestModerationActionsProps } from "@/lib/interfaces/guest-moderation";
import { IconBan, IconCircleCheck, IconFlag } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function GuestModerationActions({ target, guestName, isGuestBlocked }: GuestModerationActionsProps) {
  const { t } = useTranslation("common");
  const block = useGuestBlock();
  const [isReporting, setIsReporting] = useState(false);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button variant="outline" onClick={() => setIsReporting(true)}>
          <IconFlag />
          {t("guestModeration.report")}
        </Button>
        <Button
          variant="outline"
          disabled={block.isPending}
          onClick={() => block.mutate({ target, guestName, blocks: !isGuestBlocked })}
        >
          {isGuestBlocked ? <IconCircleCheck /> : <IconBan />}
          {t(isGuestBlocked ? "guestModeration.unblock" : "guestModeration.block")}
        </Button>
      </div>
      <p className="text-xs text-foreground/70">
        {t(isGuestBlocked ? "guestModeration.blockedNote" : "guestModeration.blockHint")}
      </p>
      <GuestReportDialog
        target={target}
        guestName={guestName}
        open={isReporting}
        onOpenChange={setIsReporting}
      />
    </div>
  );
}
