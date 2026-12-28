import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Badge } from "@/components/ui/badge";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { listImpersonationAudit } from "@/lib/api/admin";
import {
  IconClockHour3,
  IconHistory,
  IconX,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { ImpersonationAuditDrawerProps } from "@/lib/interfaces/admin";
import { formatShortDateTime } from "@/lib/format";

export function ImpersonationAuditDrawer({
  open,
  onOpenChange,
}: ImpersonationAuditDrawerProps) {
  const { t } = useTranslation("admin");

  const auditQuery = useQuery({
    queryKey: ["admin", "impersonation-audit"],
    queryFn: () => listImpersonationAudit().then((r) => r.data ?? []),
    enabled: open,
    staleTime: 0,
  });

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent>
        <DrawerHeader className="flex flex-row items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <IconClockHour3 size={14} className="text-foreground/70" />
            <DrawerTitle>
              {t("impersonationAuditDrawer.title")}
            </DrawerTitle>
          </div>
          <DrawerClose asChild>
            <button
              type="button"
              aria-label={t("common:a11y.close")}
              className="text-foreground/70 hover:text-foreground transition-colors"
            >
              <IconX size={14} />
            </button>
          </DrawerClose>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto">
          {auditQuery.isLoading ? (
            <DividedRowsSkeleton rows={4} leading="none" trailing={[]} rowClassName="p-3" />
          ) : auditQuery.isError && !auditQuery.data ? (
            <div className="p-3">
              <LoadErrorCallout
                message={t("impersonationAuditDrawer.loadFailed")}
                onRetry={() => void auditQuery.refetch()}
              />
            </div>
          ) : auditQuery.data?.length === 0 ? (
            <EmptyState
              size="compact"
              icon={IconHistory}
              title={t("impersonationAuditDrawer.empty")}
            />
          ) : (
            <div className="flex flex-col divide-y">
              {auditQuery.data?.map((entry) => (
                <div key={entry.guid} className="p-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium truncate">
                      {t("impersonationAuditDrawer.entryLabel", {
                        admin: entry.adminEmail ?? "?",
                        target: entry.targetEmail ?? "?",
                      })}
                    </p>
                    <div className="flex shrink-0 gap-1.5">
                      {entry.allowsEdits !== null && (
                        <Badge variant={entry.allowsEdits ? "warning" : "outline"}>
                          {t(
                            entry.allowsEdits
                              ? "impersonationAuditDrawer.canEdit"
                              : "impersonationAuditDrawer.viewOnly",
                          )}
                        </Badge>
                      )}
                      {!entry.endedAt && (
                        <Badge variant="success">{t("impersonationAuditDrawer.active")}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-foreground/70">
                    {entry.endedAt
                      ? t("impersonationAuditDrawer.startedAndEnded", {
                          started: formatShortDateTime(entry.startedAt),
                          ended: formatShortDateTime(entry.endedAt),
                        })
                      : t("impersonationAuditDrawer.startedOnly", {
                          started: formatShortDateTime(entry.startedAt),
                        })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
