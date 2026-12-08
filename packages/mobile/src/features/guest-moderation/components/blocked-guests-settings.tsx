import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import type { BlockedGuest } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { blockedGuestsQueryOptions, useUnblockGuest } from "@/features/guest-moderation/api/blocked-guests";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { BLOCKED_GUESTS_SKELETON_ROWS } from "@/lib/constants/guest-moderation";
import { useActiveOrgId } from "@/hooks/use-org";

export function BlockedGuestsSettings() {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = billing.data?.featureFlags?.guestModeration === true;
  const blockedGuests = useQuery(blockedGuestsQueryOptions(orgId, isEnabled));
  const unblock = useUnblockGuest(orgId);

  if (!isEnabled) return null;

  const confirmUnblock = (guest: BlockedGuest) =>
    Alert.alert(t("guestModeration.blockedList.unblockTitle", { name: guest.guestName }), t("guestModeration.blockedList.unblockDescription"), [
      { text: t("settings.org.cancel"), style: "cancel" },
      { text: t("guestModeration.blockedList.unblock"), onPress: () => unblock.mutate(guest) },
    ]);

  return (
    <SettingsSection title={t("guestModeration.blockedList.heading")} description={t("guestModeration.blockedList.description")}>
      {blockedGuests.isPending ? (
        <ListSkeleton rows={BLOCKED_GUESTS_SKELETON_ROWS} leading="icon" hasSubtitle hasTrailing />
      ) : blockedGuests.isError ? (
        <QueryErrorState
          title={t("guestModeration.blockedList.loadFailed")}
          error={blockedGuests.error}
          onRetry={() => void blockedGuests.refetch()}
          isRetrying={blockedGuests.isFetching}
        />
      ) : blockedGuests.data.length === 0 ? (
        <AppText size="sm" tone="secondary">
          {t("guestModeration.blockedList.empty")}
        </AppText>
      ) : (
        <ListGroup>
          {blockedGuests.data.map((guest) => (
            <ListRow
              key={guest.guid}
              icon="account"
              title={guest.guestName}
              subtitle={t("guestModeration.blockedList.blockedOn", {
                date: new Date(guest.blockedAt).toLocaleDateString(i18n.language, { dateStyle: "medium" }),
              })}
              actionLabel={t("guestModeration.blockedList.unblock")}
              accessibilityHint={t("guestModeration.blockedList.unblockLabel", { name: guest.guestName })}
              onPress={() => confirmUnblock(guest)}
            />
          ))}
        </ListGroup>
      )}
    </SettingsSection>
  );
}
