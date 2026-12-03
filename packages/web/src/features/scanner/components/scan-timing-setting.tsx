import type { ScanTimingSettingsChange } from "@/lib/interfaces/scan-timing";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { scanTimingSettingsSchema } from "@magic-vault/shared";
import { SettingsSection } from "@/components/settings-section";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  configureScanTiming,
  scanTimingSettingsOptions,
  scanTimingReportOptions,
} from "@/features/scanner/api/scan-timings";
import { ScanTimingReport } from "@/features/scanner/components/scan-timing-report";

export function ScanTimingSetting() {
  const { t } = useTranslation("settings");
  const { activeOrg } = useOrg();
  const options = scanTimingSettingsOptions(activeOrg?.id);
  const query = useQuery(options);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const form = useForm({
    resolver: zodResolver(scanTimingSettingsSchema),
    values: { enabled: query.data?.enabled ?? false },
  });
  const saving = useMutation({
    mutationFn: ({ orgId, enabled }: ScanTimingSettingsChange) =>
      configureScanTiming(orgId, enabled),
    onSuccess: (state, variables) => {
      queryClient.setQueryData(
        scanTimingSettingsOptions(variables.orgId).queryKey,
        { enabled: state.enabled },
      );
      queryClient.setQueryData(
        scanTimingReportOptions(variables.orgId).queryKey,
        state,
      );
    },
  });
  return (
    <SettingsSection
      heading={t("timing.heading")}
      description={t("timing.description")}
    >
      {query.isPending ? (
        <Skeleton className="h-8 w-full" />
      ) : query.isError ? (
        <LoadErrorCallout
          message={t("timing.loadFailed")}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">{t("timing.toggle")}</span>
            <Controller
              control={form.control}
              name="enabled"
              render={({ field }) => (
                <Switch
                  aria-label={t("timing.toggle")}
                  checked={field.value}
                  disabled={saving.isPending || !activeOrg}
                  onCheckedChange={(enabled) => {
                    if (activeOrg)
                      saving.mutate({ orgId: activeOrg.id, enabled });
                  }}
                />
              )}
            />
          </label>
          {saving.isError && (
            <p role="alert" className="text-sm">
              {t("timing.saveFailed")}
            </p>
          )}
          {query.data.enabled && (
            <Button
              variant="link"
              className="self-start px-0"
              onClick={() => setOpen(true)}
            >
              {t("timing.view")}
            </Button>
          )}
        </>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{t("timing.reportTitle")}</DialogTitle>
            <DialogDescription>
              {t("timing.reportDescription")}
            </DialogDescription>
          </DialogHeader>
          {open && activeOrg && (
            <ScanTimingReport key={activeOrg.id} orgId={activeOrg.id} />
          )}
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
