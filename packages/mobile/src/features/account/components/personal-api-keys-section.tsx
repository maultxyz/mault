import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { personalApiKeysQueryOptions, revokePersonalApiKey } from "@/features/account/api/local-account";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSession } from "@/lib/auth/session";
import { AUTH_PROVIDER } from "@/lib/constants/config";
import { formatShortDate } from "@/lib/dates";
import type { PersonalApiKey } from "@/lib/interfaces/auth";

export function PersonalApiKeysSection() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { user } = useSession();
  const isEnabled = useMobileAccountToolsEnabled() && AUTH_PROVIDER === "local";
  const keysOptions = personalApiKeysQueryOptions(user?.id ?? null, isEnabled);
  const keys = useQuery(keysOptions);
  const revoke = useMutation({
    mutationFn: revokePersonalApiKey,
    onSettled: () => queryClient.invalidateQueries({ queryKey: keysOptions.queryKey }),
  });
  if (!isEnabled) return null;

  const confirmRevoke = (apiKey: PersonalApiKey) =>
    Alert.alert(t("account.personalApiKeys.revokeConfirmTitle"), t("account.personalApiKeys.revokeConfirmDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("account.personalApiKeys.revoke"), style: "destructive", onPress: () => revoke.mutate(apiKey.keyPrefix) },
    ]);

  return (
    <SettingsSection title={t("account.personalApiKeys.heading")} description={t("account.personalApiKeys.description")}>
      {keys.isError ? <Callout tone="destructive" title={t("account.personalApiKeys.loadFailed")} error={keys.error} /> : null}
      {revoke.isError ? (
        <Callout tone="destructive" title={t("account.personalApiKeys.revokeFailed")} error={revoke.error} />
      ) : null}
      {keys.isPending ? (
        <ListSkeleton rows={1} hasSubtitle />
      ) : (
        <ListGroup>
          {(keys.data ?? []).map((apiKey) => (
            <ListRow
              key={apiKey.id}
              icon="key"
              title={`${apiKey.name} · ${apiKey.keyPrefix}…`}
              subtitle={
                apiKey.expiresAt
                  ? t("account.personalApiKeys.expires", { date: formatShortDate(apiKey.expiresAt, i18n.language) })
                  : t("account.personalApiKeys.noExpiry")
              }
              disabled={revoke.isPending && revoke.variables === apiKey.keyPrefix}
              onPress={() => confirmRevoke(apiKey)}
              actionLabel={t("account.personalApiKeys.revoke")}
              actionTone="destructive"
            />
          ))}
          <ListRow
            icon="plus"
            title={t("account.personalApiKeys.create")}
            onPress={() => router.push("/settings/personal-api-key-new")}
          />
        </ListGroup>
      )}
    </SettingsSection>
  );
}
