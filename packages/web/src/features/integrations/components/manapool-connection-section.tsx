import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { useManapoolConnection } from "@/features/integrations/api/use-manapool";
import { formatShortDate, formatShortDateTime } from "@/lib/format";
import { MANAPOOL_SELLER_INVENTORY_URL } from "@magic-vault/shared";
import {
  IconAlertTriangle,
  IconBuildingStore,
  IconExternalLink,
  IconLink,
  IconLoader2,
  IconReceipt,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function ManapoolConnectionSection() {
  const { t, i18n } = useTranslation("integrations");
  const {
    data: status,
    isLoading,
    isError,
    refetch,
    connect,
    disconnect,
  } = useManapoolConnection();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const numberFormat = new Intl.NumberFormat(i18n.language);
  const connection = status?.connection ?? null;
  const canManage = status?.canManage ?? false;
  return (
    <SettingsSection
      heading={t("manapool.heading")}
      description={t("manapool.description")}
    >
      {isError && (
        <LoadErrorCallout
          message={t("manapool.loadFailed")}
          onRetry={() => void refetch()}
        />
      )}
      {isLoading && <DividedRowsSkeleton rows={1} />}
      {status && !canManage && (
        <Callout variant="neutral">{t("manapool.managersOnly")}</Callout>
      )}

      {status && !status.isConfigured && (
        <Callout variant="neutral">{t("manapool.notConfigured")}</Callout>
      )}

      {status?.isConfigured && !connection && canManage && (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-foreground/70">
            {t("manapool.connectHint")} {t("manapool.linkLifetime")}
          </p>
          <div>
            <Button
              type="button"
              disabled={connect.isPending || connect.isSuccess}
              onClick={() => connect.mutate()}
            >
              {connect.isPending || connect.isSuccess ? (
                <IconLoader2 className="animate-spin" />
              ) : (
                <IconLink />
              )}
              {t("manapool.connect")}
            </Button>
          </div>
        </div>
      )}

      {status && !connection && !canManage && (
        <Callout variant="neutral">{t("manapool.notConnected")}</Callout>
      )}

      {connection && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 px-3 py-2.5 text-sm max-md:flex-wrap">
            <IconBuildingStore className="size-4 shrink-0 text-foreground/70" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="truncate font-medium">
                {t("manapool.connectedAs", { username: connection.username })}
              </p>
              <p className="text-xs text-foreground/70">
                {connection.lastUploadedAt
                  ? t("manapool.lastUploaded", {
                      date: formatShortDateTime(connection.lastUploadedAt),
                    })
                  : t("manapool.neverUploaded")}
                {" · "}
                {t("manapool.uploadedCopies", {
                  count: connection.uploadedCopyCount,
                  formattedCount: numberFormat.format(connection.uploadedCopyCount),
                })}
              </p>
            </div>
            <Button
              variant="ghost"
              nativeButton={false}
              render={
                <a
                  href={MANAPOOL_SELLER_INVENTORY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
            >
              {t("manapool.openInventory")}
              <IconExternalLink />
            </Button>
            {canManage && (
              <Button
                type="button"
                variant="ghost"
                disabled={disconnect.isPending}
                onClick={() => setConfirmDisconnect(true)}
              >
                {disconnect.isPending && <IconLoader2 className="animate-spin" />}
                {t("manapool.disconnect")}
              </Button>
            )}
          </div>
          <p className="px-3 text-sm text-foreground/70">
            {t("manapool.linkExpiry", { date: formatShortDate(connection.linkExpiresAt) })}
          </p>
          <p className="px-3 text-sm text-foreground/70">{t("manapool.uploadHint")}</p>
          <div className="flex items-center gap-3 px-3 py-2.5 text-sm max-md:flex-wrap">
            <IconReceipt className="size-4 shrink-0 text-foreground/70" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p>
                {!connection.canImportOrders
                  ? t("manapool.ordersNeedRelink")
                  : connection.receivesNewOrders
                    ? t("manapool.ordersAutomatic")
                    : t("manapool.ordersManual")}
              </p>
              {connection.canImportOrders && (
                <p className="text-xs text-foreground/70">
                  {connection.lastOrderImportedAt
                    ? t("manapool.lastOrderImported", {
                        date: formatShortDateTime(connection.lastOrderImportedAt),
                      })
                    : t("manapool.noOrdersImported")}
                  {" · "}
                  {t("manapool.importedOrderCount", {
                    count: connection.importedOrderCount,
                    formattedCount: numberFormat.format(connection.importedOrderCount),
                  })}
                </p>
              )}
            </div>
          </div>
          {connection.lastErrorCode && (
            <div role="alert">
              <Callout variant="error" icon={IconAlertTriangle}>
                {t(`business:manapool.errors.${connection.lastErrorCode}`)}
              </Callout>
            </div>
          )}
        </div>
      )}

      <DeleteDialog
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title={t("manapool.disconnectConfirmTitle")}
        description={t("manapool.disconnectConfirmDescription")}
        confirm={{ type: "simple" }}
        confirmLabel={t("manapool.disconnect")}
        onConfirm={() => {
          disconnect.mutate();
          setConfirmDisconnect(false);
        }}
      />
    </SettingsSection>
  );
}
