import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useTranslation } from "react-i18next";
import { Alert, Linking } from "react-native";
import {
  MANAPOOL_APP_CALLBACK_URL,
  MANAPOOL_CONNECT_RESULT_PARAM,
  MANAPOOL_MARKETPLACE_KEY,
  MANAPOOL_SELLER_INVENTORY_URL,
  toManapoolConnectResult,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useToast } from "@/components/ui/toast-provider";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-workflow-enabled";
import { useIsManapoolReleased } from "@/features/business/api/use-marketplace-listings-enabled";
import {
  disconnectManapool,
  manapoolConnectionQueryOptions,
  startManapoolAuthorization,
} from "@/features/integrations/api/manapool";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useActiveOrg } from "@/hooks/use-org";
import { PICK_IMPORT_ROUTE } from "@/lib/constants/business";
import { formatShortDate } from "@/lib/dates";
import { errorMessageWithReason } from "@/lib/error-reason";
import { readQueryParam } from "@/lib/url";

export function ManapoolSettingsSection() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrg()?.id ?? null;
  const isReleased = useIsManapoolReleased();
  const connectionOptions = manapoolConnectionQueryOptions(orgId, isReleased);
  const status = useQuery(connectionOptions);
  const access = useQuery(businessAccessQueryOptions(orgId));
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const formatCount = (count: number) => ({ count, formattedCount: count.toLocaleString(i18n.language) });
  const connect = useMutation({
    mutationFn: async () => {
      const { authorizeUrl } = await startManapoolAuthorization();
      const browserResult = await WebBrowser.openAuthSessionAsync(authorizeUrl, MANAPOOL_APP_CALLBACK_URL);
      if (browserResult.type !== "success") return null;
      return toManapoolConnectResult(readQueryParam(browserResult.url, MANAPOOL_CONNECT_RESULT_PARAM));
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: connectionOptions.queryKey });
      if (!result) return;
      showToast({
        message: t(`settings.manapool.connectResults.${result}`),
        tone: result === "connected" ? "success" : "destructive",
      });
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.connectFailed"), error, t), tone: "destructive" }),
  });
  const disconnect = useMutation({
    mutationFn: disconnectManapool,
    onSuccess: (next) => {
      queryClient.setQueryData(connectionOptions.queryKey, next);
      showToast({ message: t("settings.manapool.disconnected"), tone: "success" });
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.disconnectFailed"), error, t), tone: "destructive" }),
  });
  if (!isReleased) return null;
  const connection = status.data?.connection ?? null;
  const canManage = status.data?.canManage ?? false;

  const showConnectionActions = () =>
    Alert.alert(t("settings.manapool.actionsTitle"), undefined, [
      { text: t("settings.manapool.openInventory"), onPress: () => void Linking.openURL(MANAPOOL_SELLER_INVENTORY_URL) },
      ...(canManage
        ? [
            {
              text: t("settings.manapool.disconnect"),
              style: "destructive" as const,
              onPress: () =>
                Alert.alert(t("settings.manapool.disconnectConfirmTitle"), t("settings.manapool.disconnectConfirmDescription"), [
                  { text: t("settings.manapool.cancel"), style: "cancel" },
                  { text: t("settings.manapool.disconnect"), style: "destructive", onPress: () => disconnect.mutate() },
                ]),
            },
          ]
        : []),
      { text: t("settings.manapool.cancel"), style: "cancel" },
    ]);

  return (
    <SettingsSection title={t("settings.manapool.heading")} description={t("settings.manapool.description")}>
      {status.isError ? <Callout tone="destructive" title={t("settings.manapool.loadFailed")} error={status.error} /> : null}
      {status.data && !status.data.isConfigured ? <Callout tone="info" title={t("settings.manapool.notConfigured")} /> : null}
      {status.data && !canManage ? <Callout tone="info" title={t("settings.manapool.managersOnly")} /> : null}
      {connection?.lastErrorCode ? (
        <Callout tone="destructive" title={t(`settings.manapool.errors.${connection.lastErrorCode}`)} />
      ) : null}
      {status.data && !connection && !canManage ? (
        <AppText size="sm" tone="secondary">
          {t("settings.manapool.notConnected")}
        </AppText>
      ) : null}
      {status.data && !connection && isWorkflowEnabled && access.data?.canFulfilOrders ? (
        <ListGroup>
          <ListRow
            icon="upload"
            title={t("settings.manapool.importCsv")}
            subtitle={t("settings.manapool.csvHint")}
            subtitleNumberOfLines={3}
            onPress={() =>
              router.push({ pathname: PICK_IMPORT_ROUTE, params: { channel: MANAPOOL_MARKETPLACE_KEY } })
            }
          />
        </ListGroup>
      ) : null}
      {status.data && (connection || (canManage && status.data.isConfigured)) ? (
        <ListGroup>
          {connection ? (
            <ListRow
              icon="store"
              title={t("settings.manapool.connectedAs", { username: connection.username })}
              subtitle={[
                connection.lastUploadedAt
                  ? t("settings.manapool.lastUploaded", { date: formatShortDate(connection.lastUploadedAt, i18n.language) })
                  : t("settings.manapool.neverUploaded"),
                t("settings.manapool.uploadedCopies", formatCount(connection.uploadedCopyCount)),
              ].join("\n")}
              subtitleNumberOfLines={2}
              disabled={disconnect.isPending}
              onPress={showConnectionActions}
              onLongPress={showConnectionActions}
              longPressLabel={t("settings.manapool.actionsTitle")}
            />
          ) : (
            <ListRow
              icon="plus"
              title={t("settings.manapool.connect")}
              subtitle={t("settings.manapool.connectHint")}
              disabled={connect.isPending}
              onPress={() => connect.mutate()}
            />
          )}
        </ListGroup>
      ) : null}
      {status.data && !connection && canManage && status.data.isConfigured ? (
        <AppText size="sm" tone="secondary">
          {t("settings.manapool.linkLifetime")}
        </AppText>
      ) : null}
      {connection ? (
        <AppText size="sm" tone="secondary">
          {t("settings.manapool.linkExpiry", { date: formatShortDate(connection.linkExpiresAt, i18n.language) })}
        </AppText>
      ) : null}
      {connection ? (
        <AppText size="sm" tone="secondary">
          {t("settings.manapool.uploadHint")}
        </AppText>
      ) : null}
      {connection ? (
        <AppText size="sm" tone="secondary">
          {[
            !connection.canImportOrders
              ? t("settings.manapool.ordersNeedRelink")
              : connection.receivesNewOrders
                ? t("settings.manapool.ordersAutomatic")
                : t("settings.manapool.ordersManual"),
            connection.canImportOrders
              ? connection.lastOrderImportedAt
                ? t("settings.manapool.lastOrderImported", {
                    date: formatShortDate(connection.lastOrderImportedAt, i18n.language),
                  })
                : t("settings.manapool.noOrdersImported")
              : null,
          ]
            .filter(Boolean)
            .join("\n")}
        </AppText>
      ) : null}
    </SettingsSection>
  );
}
