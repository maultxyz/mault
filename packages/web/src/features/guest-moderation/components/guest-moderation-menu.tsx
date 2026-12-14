import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useGuestBlock } from "@/features/guest-moderation/api/guest-moderation";
import { GuestReportDialog } from "@/features/guest-moderation/components/guest-report-dialog";
import type { GuestModerationMenuProps } from "@/lib/interfaces/guest-moderation";
import { IconBan, IconCircleCheck, IconDots, IconFlag } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function GuestModerationMenu({ target, guestName, isGuestBlocked }: GuestModerationMenuProps) {
  const { t } = useTranslation("common");
  const block = useGuestBlock();
  const [isReporting, setIsReporting] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("guestModeration.menuLabel")}
              title={t("guestModeration.menuLabel")}
            />
          }
        >
          <IconDots />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setIsReporting(true)}>
            <IconFlag />
            {t("guestModeration.report")}
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={block.isPending}
            onClick={() => block.mutate({ target, guestName, blocks: !isGuestBlocked })}
          >
            {isGuestBlocked ? <IconCircleCheck /> : <IconBan />}
            {t(isGuestBlocked ? "guestModeration.unblock" : "guestModeration.block")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <GuestReportDialog
        target={target}
        guestName={guestName}
        open={isReporting}
        onOpenChange={setIsReporting}
      />
    </>
  );
}
