import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { PlanNotice } from "@/components/plan-notice";
import { SettingsSection, SettingsSections } from "@/components/settings-section";
import { SettingsSectionsSkeleton } from "@/components/settings-section-skeleton";
import { Button } from "@/components/ui/button";
import { useBilling } from "@/features/billing/api/use-billing";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  csvExportTemplatesQueryOptions,
  deleteCsvExportTemplate,
} from "@/features/csv-export-templates/api/csv-export-templates";
import { CsvExportTemplateDialog } from "@/features/csv-export-templates/components/csv-export-template-dialog";
import { CsvExportTemplateRow } from "@/features/csv-export-templates/components/csv-export-template-row";
import { gamesQueryOptions } from "@/features/games/api/games";
import { CSV_EXPORT_TEMPLATES_SKELETON_SECTIONS } from "@/lib/constants/csv-export-templates";
import { toast } from "@/lib/toast";
import type { CsvExportTemplate } from "@magic-vault/shared";
import { IconFileExport, IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function CsvExportTemplateList() {
  const { t } = useTranslation("settings");
  const { activeOrg } = useOrg();
  const { billing } = useBilling();
  const queryClient = useQueryClient();
  const templatesOptions = csvExportTemplatesQueryOptions(activeOrg?.id, true);
  const templates = useQuery(templatesOptions);
  const games = useQuery(gamesQueryOptions);
  const activeGames = useMemo(() => (games.data ?? []).filter((game) => game.isActive), [games.data]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CsvExportTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CsvExportTemplate | null>(null);
  const isPlanLocked = billing?.customCsvExports === false;

  const remove = useMutation({
    mutationFn: deleteCsvExportTemplate,
    onSuccess: (result) => {
      if (!result.success || !result.data) {
        toast.error(result.message || t("csvExports.list.deleteFailed"));
        return;
      }
      queryClient.setQueryData(templatesOptions.queryKey, result.data);
    },
    onError: () => toast.error(t("csvExports.list.deleteFailed")),
  });

  if (templates.isError || games.isError) {
    return (
      <LoadErrorCallout
        message={t("csvExports.list.loadFailed")}
        onRetry={() => {
          void templates.refetch();
          void games.refetch();
        }}
      />
    );
  }

  if (!templates.data || !games.data) {
    return <SettingsSectionsSkeleton sections={CSV_EXPORT_TEMPLATES_SKELETON_SECTIONS} />;
  }

  const openDialog = (template: CsvExportTemplate | null) => {
    setEditing(template);
    setDialogOpen(true);
  };

  return (
    <SettingsSections>
      {isPlanLocked && (
        <PlanNotice message={t("csvExports.list.planLocked")} linkLabel={t("csvExports.list.upgrade")} />
      )}
      <SettingsSection
        heading={t("csvExports.list.heading")}
        description={t("csvExports.list.description")}
        action={
          <Button onClick={() => openDialog(null)} disabled={isPlanLocked || activeGames.length === 0}>
            <IconPlus />
            {t("csvExports.list.add")}
          </Button>
        }
      >
        {templates.data.length === 0 ? (
          <EmptyState
            size="compact"
            icon={IconFileExport}
            title={t("csvExports.list.emptyTitle")}
            description={t("csvExports.list.emptyDescription")}
          />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {templates.data.map((template) => (
              <CsvExportTemplateRow
                key={template.guid}
                template={template}
                game={games.data.find((game) => game.guid === template.gameGuid)}
                onEdit={openDialog}
                onDelete={setDeleteTarget}
              />
            ))}
          </ul>
        )}
      </SettingsSection>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={t("csvExports.list.deleteTitle")}
        description={t("csvExports.list.deleteDescription", { name: deleteTarget?.name })}
        onConfirm={() => {
          if (deleteTarget) remove.mutate(deleteTarget.guid);
        }}
      />
      <CsvExportTemplateDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        template={editing}
        games={activeGames}
      />
    </SettingsSections>
  );
}
