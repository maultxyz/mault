import { router } from "expo-router";
import { EMPLOYEE_TITLES_MAX, grantedPermissionCounts } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { useEmployeeTitles } from "@/features/business/api/use-employee-titles";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { EMPLOYEE_TITLE_ROUTE } from "@/lib/constants/business";

export function EmployeeTitlesSettings() {
  const { t } = useTranslation();
  const { isAvailable, query, titles, members, canEdit } = useEmployeeTitles();
  if (!isAvailable || query.isLoading) return null;

  return (
    <SettingsSection
      title={t("settings.business.employeeTitles.heading")}
      description={t("settings.business.employeeTitles.description")}
    >
      {query.isError && !query.data ? (
        <QueryErrorState error={query.error} onRetry={() => void query.refetch()} isRetrying={query.isFetching} />
      ) : (
        <>
          {!canEdit ? (
            <AppText size="xs" tone="secondary">
              {t("settings.business.employeeTitles.ownersOnly")}
            </AppText>
          ) : null}
          {titles.length === 0 ? (
            <AppText size="sm" tone="secondary">
              {t("settings.business.employeeTitles.empty")}
            </AppText>
          ) : null}
          {titles.length > 0 || canEdit ? (
            <ListGroup>
              {titles.map((title) => {
                const granted = grantedPermissionCounts(title.permissions);
                const people = members.filter((member) => member.titleGuid === title.guid);
                return (
                  <ListRow
                    key={title.guid}
                    icon="account"
                    title={title.name}
                    subtitle={[
                      granted.length > 0
                        ? granted
                            .map(({ stage, count, total }) =>
                              t("settings.business.employeeTitles.granted", {
                                stage: t(`business.stages.${stage}`),
                                granted: count,
                                total,
                              }),
                            )
                            .join(" · ")
                        : t("settings.business.employeeTitles.noPermissions"),
                      people.length > 0
                        ? people.map((member) => member.name).join(", ")
                        : t("settings.business.employeeTitles.nobody"),
                    ].join("\n")}
                    subtitleNumberOfLines={5}
                    onPress={
                      canEdit
                        ? () => router.push({ pathname: EMPLOYEE_TITLE_ROUTE, params: { guid: title.guid } })
                        : undefined
                    }
                  />
                );
              })}
              {canEdit && titles.length < EMPLOYEE_TITLES_MAX ? (
                <ListRow
                  icon="plus"
                  title={t("settings.business.employeeTitles.add")}
                  onPress={() => router.push(EMPLOYEE_TITLE_ROUTE)}
                />
              ) : null}
            </ListGroup>
          ) : null}
        </>
      )}
    </SettingsSection>
  );
}
