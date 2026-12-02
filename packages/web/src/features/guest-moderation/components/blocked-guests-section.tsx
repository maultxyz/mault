import { Callout } from "@/components/callout";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { blockedGuestsQueryOptions, useUnblockGuest } from "@/features/guest-moderation/api/blocked-guests";
import { BLOCKED_GUESTS_SKELETON_ROWS } from "@/lib/constants/guest-moderation";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function BlockedGuestsSection() {
  const { t, i18n } = useTranslation("common");
  const isEnabled = useFeatureFlag("guestModeration");
  const { activeOrg } = useOrg();
  const blockedGuests = useQuery({ ...blockedGuestsQueryOptions(activeOrg?.id), enabled: isEnabled && !!activeOrg?.id });
  const unblock = useUnblockGuest(activeOrg?.id);

  if (!isEnabled) return null;

  const blockedOn = (blockedAt: string) =>
    t("guestModeration.blockedList.blockedOn", {
      date: new Date(blockedAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
    });

  return (
    <SettingsSection
      heading={t("guestModeration.blockedList.heading")}
      description={t("guestModeration.blockedList.description")}
    >
      {blockedGuests.isPending ? (
        <DividedRowsSkeleton rows={BLOCKED_GUESTS_SKELETON_ROWS} lines={["title", "subtitle"]} trailing={["button"]} />
      ) : blockedGuests.isError ? (
        <Callout
          variant="error"
          icon={IconAlertTriangle}
          action={
            <Button variant="outline" onClick={() => void blockedGuests.refetch()}>
              {t("a11y.retry")}
            </Button>
          }
        >
          {t("guestModeration.blockedList.loadFailed")}
        </Callout>
      ) : blockedGuests.data.length === 0 ? (
        <p className="text-sm text-foreground/70">{t("guestModeration.blockedList.empty")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {blockedGuests.data.map((guest) => (
            <li key={guest.guid} className="flex items-center gap-2 py-2 md:py-1.5">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{guest.guestName}</span>
                <span className="text-xs text-foreground/70">{blockedOn(guest.blockedAt)}</span>
              </div>
              <Button
                variant="outline"
                aria-label={t("guestModeration.blockedList.unblockLabel", { name: guest.guestName })}
                disabled={unblock.isPending && unblock.variables?.guid === guest.guid}
                onClick={() => unblock.mutate(guest)}
              >
                {t("guestModeration.blockedList.unblock")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
