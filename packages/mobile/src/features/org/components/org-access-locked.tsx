import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ScrollView, View } from "react-native";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { useSwitchOrg } from "@/hooks/use-org";
import { clearOrgAccessLock } from "@/lib/api/org-access-lock";
import { signOutAndForgetPushDevice } from "@/features/push-notifications/lib/sign-out";
import { useSession } from "@/lib/auth/session";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { OrgAccessLockedProps } from "@/lib/interfaces/api";
import { ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE } from "@magic-vault/shared";

export function OrgAccessLocked({ lock }: OrgAccessLockedProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const switchOrg = useSwitchOrg();
  const { organizations } = useSession();
  const otherOrganizations = organizations.filter((org) => org.id !== lock.orgId);
  const lockedOrgName = organizations.find((org) => org.id === lock.orgId)?.name ?? "";

  const tryAgain = () => {
    clearOrgAccessLock(lock.orgId);
    void queryClient.invalidateQueries();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: SCREEN_GUTTER, gap: SPACING.xl }}>
      <EmptyState
        icon="account"
        title={t("settings.org.seatLocked.title", { name: lockedOrgName })}
        description={
          lock.code === ORGANIZATION_MEMBERSHIP_LIMIT_ERROR_CODE
            ? t("settings.org.seatLocked.membershipLimitDescription", { count: lock.limit, name: lockedOrgName })
            : t("settings.org.seatLocked.description", { count: lock.limit })
        }
        action={<Button variant="secondary" icon="refresh" label={t("settings.org.seatLocked.tryAgain")} onPress={tryAgain} />}
      />
      {otherOrganizations.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("settings.org.seatLocked.switchHeading")} />
          <ListGroup>
            {otherOrganizations.map((org) => (
              <ListRow key={org.id} icon="account" title={org.name} onPress={() => switchOrg(org.id)} />
            ))}
          </ListGroup>
        </View>
      ) : null}
      <ListGroup>
        <ListRow
          icon="logout"
          tone="destructive"
          title={t("account.signOut")}
          onPress={() => {
            queryClient.clear();
            void signOutAndForgetPushDevice();
          }}
        />
      </ListGroup>
    </ScrollView>
  );
}
