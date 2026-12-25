import { csvExportColumnHeader, marketplaceByKey, type CsvExportTemplate } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { useToast } from "@/components/ui/toast-provider";
import { csvExportTemplatesQueryOptions, deleteCsvExportTemplate } from "@/features/csv-export-templates/api/csv-export-templates";
import { useCsvExportTemplatesEnabled } from "@/features/csv-export-templates/api/use-csv-export-templates-enabled";
import { gamesQueryOptions } from "@/features/games/api/games";
import { billingQueryOptions } from "@/features/org/api/billing";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { useActiveOrgId } from "@/hooks/use-org";
import { CSV_EXPORT_TEMPLATE_PATHNAME, CSV_EXPORT_TEMPLATE_SUMMARY_MAX_COLUMNS } from "@/lib/constants/csv-export-templates";
import { errorMessageWithReason } from "@/lib/error-reason";

export default function ExportsSettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const isEnabled = useCsvExportTemplatesEnabled();
  const billing = useQuery(billingQueryOptions(orgId));
  const templatesOptions = csvExportTemplatesQueryOptions(orgId, isEnabled);
  const templates = useQuery(templatesOptions);
  const games = useQuery(gamesQueryOptions);
  const isPlanLocked = billing.data?.customCsvExports === false;

  const remove = useMutation({
    mutationFn: (template: CsvExportTemplate) => deleteCsvExportTemplate(template.guid),
    onSuccess: (remaining) => queryClient.setQueryData(templatesOptions.queryKey, remaining),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.csvExports.list.deleteFailed"), error, t), tone: "destructive" }),
  });

  if (billing.data && !isEnabled) return <Redirect href="/settings" />;

  const confirmDelete = (template: CsvExportTemplate) =>
    Alert.alert(
      t("settings.csvExports.list.deleteTitle"),
      t("settings.csvExports.list.deleteDescription", { name: template.name }),
      [
        { text: t("common.cancel"), style: "cancel" },
        { text: t("settings.csvExports.list.deleteButton"), style: "destructive", onPress: () => remove.mutate(template) },
      ],
    );

  const summaryOf = (template: CsvExportTemplate) => {
    const game = games.data?.find((candidate) => candidate.guid === template.gameGuid);
    const headers = template.columns.map((column) => csvExportColumnHeader(column, game));
    const hiddenCount = headers.length - CSV_EXPORT_TEMPLATE_SUMMARY_MAX_COLUMNS;
    return [
      [template.gameName, marketplaceByKey(template.marketplace)?.name].filter(Boolean).join(" · "),
      [
        headers.slice(0, CSV_EXPORT_TEMPLATE_SUMMARY_MAX_COLUMNS).join(", "),
        hiddenCount > 0 ? t("settings.csvExports.list.moreColumns", { count: hiddenCount }) : null,
      ]
        .filter(Boolean)
        .join(" "),
    ].join("\n");
  };

  return (
    <SettingsPage
      title={t("settings.sections.exports.title")}
      isLoading={templates.isPending}
      isLoadError={templates.isError && !templates.data}
      isRetryingLoad={templates.isFetching}
      onRetryLoad={() => void templates.refetch()}
      onRefresh={() => Promise.all([templates.refetch(), games.refetch()])}
    >
      <AppText size="sm" tone="secondary">
        {t("settings.csvExports.list.description")}
      </AppText>
      {isPlanLocked ? <Callout tone="info" title={t("settings.csvExports.list.planLocked")} /> : null}
      {templates.data?.length === 0 ? (
        <EmptyState
          icon="download"
          title={t("settings.csvExports.list.emptyTitle")}
          description={isPlanLocked ? undefined : t("settings.csvExports.list.emptyDescription")}
        />
      ) : null}
      {(templates.data?.length ?? 0) > 0 || !isPlanLocked ? (
        <ListGroup>
          {(templates.data ?? []).map((template) => (
            <ListRow
              key={template.guid}
              icon="download"
              title={template.name}
              subtitle={summaryOf(template)}
              subtitleNumberOfLines={3}
              disabled={remove.isPending && remove.variables?.guid === template.guid}
              onPress={() => router.push({ pathname: CSV_EXPORT_TEMPLATE_PATHNAME, params: { guid: template.guid } })}
              onLongPress={() => confirmDelete(template)}
              longPressLabel={t("settings.csvExports.list.delete", { name: template.name })}
              swipeDestructiveAction={{
                label: t("settings.csvExports.list.deleteButton"),
                onPress: () => confirmDelete(template),
              }}
            />
          ))}
          {isPlanLocked ? null : (
            <ListRow
              icon="plus"
              title={t("settings.csvExports.list.add")}
              onPress={() => router.push(CSV_EXPORT_TEMPLATE_PATHNAME)}
            />
          )}
        </ListGroup>
      ) : null}
    </SettingsPage>
  );
}
