import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams } from "expo-router";
import {
  employeeTitleFormSchema,
  NEW_EMPLOYEE_TITLE_PERMISSIONS,
  type EmployeeTitleFormValues,
} from "@magic-vault/shared";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { Surface } from "@/components/ui/surface";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { deleteEmployeeTitle, saveEmployeeTitle } from "@/features/business/api/employee-titles";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { useEmployeeTitles } from "@/features/business/api/use-employee-titles";
import { PermissionSwitchGroups } from "@/features/business/components/permission-switch-groups";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { translateFormErrorMessage } from "@/lib/form-validation";

export default function EmployeeTitleScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { guid } = useLocalSearchParams<{ guid?: string }>();
  const { refresh } = useBusinessAction();
  const { titles, members } = useEmployeeTitles();
  const title = titles.find((entry) => entry.guid === guid) ?? null;
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const form = useForm<EmployeeTitleFormValues>({
    resolver: zodResolver(employeeTitleFormSchema),
    defaultValues: {
      name: title?.name ?? "",
      permissions: title?.permissions ?? NEW_EMPLOYEE_TITLE_PERMISSIONS,
      memberUserIds: title
        ? members.filter((member) => member.titleGuid === title.guid).map((member) => member.userId)
        : [],
    },
  });

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await refresh();
      router.back();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("business.actionFailed"));
    }
  };

  const remove = async (titleGuid: string) => {
    setIsDeleting(true);
    await run(() => deleteEmployeeTitle(titleGuid));
    setIsDeleting(false);
  };

  const confirmDelete = (titleGuid: string, name: string) =>
    Alert.alert(
      t("settings.business.employeeTitles.deleteTitle", { name }),
      t("settings.business.employeeTitles.deleteDescription"),
      [
        { text: t("settings.org.cancel"), style: "cancel" },
        {
          text: t("settings.business.employeeTitles.deleteConfirm"),
          style: "destructive",
          onPress: () => void remove(titleGuid),
        },
      ],
    );

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t(guid ? "settings.business.employeeTitles.editTitle" : "settings.business.employeeTitles.add")}
      />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("settings.business.employeeTitles.save")}
            loading={form.formState.isSubmitting}
            disabled={isDeleting || (!!guid && !title)}
            onPress={form.handleSubmit((values) => run(() => saveEmployeeTitle(title?.guid ?? null, values)))}
          />
        }
      >
        {error ? <Callout tone="destructive" title={error} /> : null}
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.business.employeeTitles.name")}
              placeholder={t("settings.business.employeeTitles.namePlaceholder")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="done"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
        <SettingsSection title={t("settings.business.employeeTitles.permissions")}>
          <Controller
            control={form.control}
            name="permissions"
            render={({ field }) => <PermissionSwitchGroups permissions={field.value} onChange={field.onChange} />}
          />
        </SettingsSection>
        <SettingsSection title={t("settings.business.employeeTitles.people")}>
          {members.length === 0 ? (
            <AppText size="sm" tone="secondary">
              {t("settings.business.employeeTitles.noPeople")}
            </AppText>
          ) : (
            <Controller
              control={form.control}
              name="memberUserIds"
              render={({ field }) => (
                <Surface style={{ gap: SPACING.lg }}>
                  {members.map((member) => {
                    const otherTitle = titles.find(
                      (entry) => entry.guid === member.titleGuid && entry.guid !== title?.guid,
                    );
                    return (
                      <SwitchRow
                        key={member.userId}
                        title={member.name}
                        description={
                          otherTitle
                            ? t("settings.business.employeeTitles.currentTitle", { name: otherTitle.name })
                            : undefined
                        }
                        value={field.value.includes(member.userId)}
                        onValueChange={(isOn) =>
                          field.onChange(
                            isOn
                              ? [...field.value, member.userId]
                              : field.value.filter((userId) => userId !== member.userId),
                          )
                        }
                      />
                    );
                  })}
                </Surface>
              )}
            />
          )}
        </SettingsSection>
        {title ? (
          <Button
            variant="destructive"
            label={t("settings.business.employeeTitles.deleteConfirm")}
            loading={isDeleting}
            onPress={() => confirmDelete(title.guid, title.name)}
          />
        ) : null}
      </PinnedActionsLayout>
    </View>
  );
}
