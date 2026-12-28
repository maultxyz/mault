import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { TextField } from "@/components/ui/text-field";
import { useEmployeeTitles } from "@/features/business/api/use-employee-titles";
import { ShopLogosSettings } from "@/features/business/components/shop-logos-settings";
import { ShopPhotoSettings } from "@/features/business/components/shop-photo-settings";
import { BlockedGuestsSettings } from "@/features/guest-moderation/components/blocked-guests-settings";
import { OrgProfileDomainsSection } from "@/features/org-profile/components/org-profile-domains-section";
import { useMobileAccountToolsEnabled } from "@/features/org/api/use-mobile-account-tools-enabled";
import { billingQueryOptions } from "@/features/org/api/billing";
import { deleteOrganizationConfirmationSchema } from "@/features/org/lib/delete-organization-schema";
import { SettingsPage } from "@/features/settings/components/settings-page";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useOrgSettingsDraft } from "@/features/settings/api/use-org-settings-draft";
import { OrgVisibilitySettingsSections } from "@/features/settings/components/org-visibility-settings-sections";
import {
  cancelInvitation,
  deleteOrganization,
  organizationQueryOptions,
  removeMember,
  renameOrganization,
  updateMemberRole,
} from "@/features/org/api/organization";
import { useActiveOrg } from "@/hooks/use-org";
import { refreshOrganizations, useSession } from "@/lib/auth/session";
import type { DeleteOrganizationConfirmationValues } from "@/lib/interfaces/forms";
import type { OrganizationSettingsProps, OrgMember, OrgRole } from "@/lib/interfaces/settings";
import {
  organizationDeletionCancelsSubscription,
  organizationNameFormSchema,
  type OrganizationNameFormValues,
} from "@magic-vault/shared";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { AUTH_PROVIDER } from "@/lib/constants/config";
import { formatShortDate } from "@/lib/dates";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";

export function OrganizationSettings({ part }: OrganizationSettingsProps) {
  const { t, i18n } = useTranslation();
  const showsOrganization = part !== "members";
  const showsMembers = part !== "organization";
  const showsOrgVisibility = part === "organization";
  const settingsDraft = useOrgSettingsDraft();
  const queryClient = useQueryClient();
  const org = useActiveOrg();
  const { user } = useSession();
  const orgId = org?.id ?? null;
  const role = (org?.role ?? "member") as OrgRole;
  const canManage = role === "owner" || role === "admin";
  const { titleNameOf } = useEmployeeTitles();
  const showsActivityLog = useMobileAccountToolsEnabled() && showsMembers && canManage && AUTH_PROVIDER === "local";
  const details = useQuery(organizationQueryOptions(orgId, org?.name ?? ""));
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const [roleSheet, setRoleSheet] = useState<OrgMember | null>(null);
  const [error, setError] = useState(false);
  const deletionCancelsSubscription = organizationDeletionCancelsSubscription(billing);
  const memberLimit = billing?.maxMembersPerOrg ?? null;
  const memberLimitReached = memberLimit != null && (billing?.memberCount ?? 0) >= memberLimit;
  const canRename = canManage && !!details.data?.canRename;

  const renameForm = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    values: { name: details.data?.name ?? org?.name ?? "" },
    resetOptions: { keepDirtyValues: true },
  });
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const organizationName = details.data?.name ?? org?.name ?? "";
  const deleteConfirmationForm = useForm<DeleteOrganizationConfirmationValues>({
    resolver: zodResolver(deleteOrganizationConfirmationSchema(organizationName)),
    defaultValues: { confirmationName: "" },
  });
  const hasTypedOrganizationName =
    organizationName.trim().length > 0 && deleteConfirmationForm.watch("confirmationName").trim() === organizationName.trim();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["organization", orgId] });
    await queryClient.invalidateQueries({ queryKey: billingQueryOptions(orgId).queryKey });
  };
  const mutate = useMutation({
    mutationFn: async (task: () => Promise<void>) => task(),
    onMutate: () => setError(false),
    onError: () => setError(true),
    onSuccess: () => void refresh(),
  });

  const run = (task: () => Promise<void>) => mutate.mutateAsync(task).catch(() => undefined);

  const confirmRemove = (member: OrgMember) =>
    Alert.alert(t("settings.org.removeMemberTitle"), t("settings.org.removeMemberDescription", { name: member.name || member.email }), [
      { text: t("settings.org.cancel"), style: "cancel" },
      { text: t("settings.org.remove"), style: "destructive", onPress: () => void run(() => removeMember(orgId ?? "", member.id)) },
    ]);

  const confirmCancelInvite = (invitation: { id: string; email: string }) =>
    Alert.alert(t("settings.org.cancelInviteTitle"), invitation.email, [
      { text: t("settings.org.keepInvite"), style: "cancel" },
      {
        text: t("settings.org.cancelInvite"),
        style: "destructive",
        onPress: () => void run(() => cancelInvitation(invitation.id)),
      },
    ]);

  const saveName = renameForm.handleSubmit((values) =>
    run(async () => {
      await renameOrganization(orgId ?? "", values.name.trim());
      renameForm.reset({ name: values.name.trim() });
      await refreshOrganizations();
    }),
  );

  const stopConfirmingDelete = () => {
    setIsConfirmingDelete(false);
    deleteConfirmationForm.reset();
  };
  const deleteAfterNameConfirmation = deleteConfirmationForm.handleSubmit(() =>
    run(async () => {
      await deleteOrganization(orgId ?? "");
      queryClient.clear();
      await refreshOrganizations();
      router.back();
    }),
  );

  const invitations = details.data?.invitations ?? [];
  const isLoadError = details.isError && !details.data;
  const isNameDirty = !isLoadError && canRename && renameForm.formState.isDirty;
  const isSettingsDirty = showsOrgVisibility && settingsDraft.isDirty;
  const saveAll = () => {
    if (isNameDirty) void saveName();
    if (isSettingsDirty) settingsDraft.save();
  };
  const discardAll = () => {
    renameForm.reset(undefined, DISCARD_RESET_OPTIONS);
    if (showsOrgVisibility) settingsDraft.discard();
  };
  const title = part === "members" ? t("settings.sections.members.title") : t("settings.sections.organization.title");
  return (
    <SettingsPage
      title={title}
      isLoading={details.isLoading || (showsOrgVisibility && settingsDraft.isLoading)}
      isLoadError={isLoadError}
      isRetryingLoad={details.isFetching}
      onRetryLoad={() => void details.refetch()}
      onRefresh={() => details.refetch()}
      isDirty={isNameDirty || isSettingsDirty}
      isSaving={mutate.isPending || (showsOrgVisibility && settingsDraft.isSaving)}
      saveError={showsOrgVisibility && settingsDraft.saveError}
      onSave={saveAll}
      onDiscard={discardAll}
    >
      {error || details.isError ? <Callout tone="destructive" title={t("settings.org.failed")} /> : null}

      {showsOrganization && canRename ? (
        <Controller
          control={renameForm.control}
          name="name"
          render={({ field, fieldState }) => (
            <TextField
              label={t("settings.org.nameLabel")}
              value={field.value}
              onBlur={field.onBlur}
              onChangeText={field.onChange}
              returnKeyType="done"
              error={translateFormErrorMessage(t, fieldState.error?.message)}
            />
          )}
        />
      ) : null}

      {showsOrgVisibility ? <OrgVisibilitySettingsSections draft={settingsDraft} /> : null}

      {part === "all" ? <OrgProfileDomainsSection /> : null}

      {part === "all" ? <ShopPhotoSettings /> : null}
      {part === "all" ? <ShopLogosSettings /> : null}

      {showsMembers ? (
        <SettingsSection title={t("settings.org.membersHeading")}>
          {details.data && !details.data.canManageMembers ? (
            <AppText size="xs" tone="secondary">
              {t("settings.org.membersUnavailable")}
            </AppText>
          ) : (
            <ListGroup>
              {(details.data?.members ?? []).map((member) => {
                const isSelf = member.userId === user?.id;
                const editable = canManage && !isSelf && member.role !== "owner";
                return (
                  <ListRow
                    key={member.id}
                    icon="account"
                    title={member.name || member.email}
                    subtitle={[member.email, isSelf ? t("settings.org.you") : null, titleNameOf(member.userId)]
                      .filter(Boolean)
                      .join(" · ")}
                    value={t(`settings.org.roles.${member.role}`)}
                    onPress={editable ? () => setRoleSheet(member) : undefined}
                    onLongPress={editable ? () => setRoleSheet(member) : undefined}
                    longPressLabel={editable ? t("settings.org.changeRole") : undefined}
                  />
                );
              })}
              {canManage ? (
                <ListRow
                  icon="plus"
                  title={t("settings.org.inviteMemberHeading")}
                  subtitle={memberLimitReached ? t("settings.org.memberLimitReached", { count: memberLimit }) : undefined}
                  disabled={memberLimitReached}
                  onPress={() => router.push("/settings/invite-member")}
                />
              ) : null}
            </ListGroup>
          )}
        </SettingsSection>
      ) : null}

      {showsMembers && canManage && invitations.length > 0 ? (
        <SettingsSection title={t("settings.org.pendingInvites")}>
          <ListGroup>
            {invitations.map((invitation) => (
              <ListRow
                key={invitation.id}
                icon="send"
                title={invitation.email}
                subtitle={[
                  t(`settings.org.roles.${invitation.role}`),
                  invitation.expiresAt
                    ? t("settings.org.inviteExpires", { date: formatShortDate(invitation.expiresAt, i18n.language) })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                onPress={() => confirmCancelInvite(invitation)}
                actionLabel={t("settings.org.cancelInvite")}
                actionTone="destructive"
              />
            ))}
          </ListGroup>
        </SettingsSection>
      ) : null}

      {showsActivityLog ? (
        <ListGroup>
          <ListRow
            icon="clock"
            title={t("settings.org.activityLog.title")}
            subtitle={t("settings.org.activityLog.description")}
            subtitleNumberOfLines={3}
            onPress={() => router.push("/settings/activity-log")}
          />
        </ListGroup>
      ) : null}

      {part === "all" ? <BlockedGuestsSettings /> : null}

      {showsOrganization && role === "owner" ? (
        <SettingsSection title={t("settings.org.dangerZoneHeading")}>
          <ListGroup>
            <ListRow
              icon="trash"
              tone="destructive"
              title={t("settings.org.deleteOrganization")}
              subtitle={t("settings.org.deleteWarning", { name: org?.name ?? "" })}
              subtitleNumberOfLines={3}
              disabled={isConfirmingDelete}
              onPress={() => setIsConfirmingDelete(true)}
            />
          </ListGroup>
          {isConfirmingDelete ? (
            <>
              <AppText size="sm" tone="secondary">
                {t("settings.org.deleteOrgDescription", { name: organizationName })}
              </AppText>
              {deletionCancelsSubscription ? (
                <AppText size="sm" weight="medium">
                  {t("settings.org.deleteCancelsSubscription")}
                </AppText>
              ) : null}
              <Controller
                control={deleteConfirmationForm.control}
                name="confirmationName"
                render={({ field }) => (
                  <TextField
                    label={t("settings.org.deleteConfirmLabel", { name: organizationName })}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChangeText={field.onChange}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                  />
                )}
              />
              <Button
                variant="destructive"
                icon="trash"
                label={t("settings.org.deleteOrganization")}
                disabled={!hasTypedOrganizationName}
                loading={mutate.isPending}
                onPress={() => void deleteAfterNameConfirmation()}
              />
              <Button variant="ghost" label={t("settings.org.cancel")} onPress={stopConfirmingDelete} />
            </>
          ) : null}
        </SettingsSection>
      ) : null}

      <OptionSheet
        visible={roleSheet !== null}
        title={roleSheet ? roleSheet.name || roleSheet.email : t("settings.org.changeRole")}
        options={[
          { value: "admin", label: t("settings.org.roles.admin") },
          { value: "member", label: t("settings.org.roles.member") },
          { value: "remove", label: t("settings.org.remove") },
        ]}
        selected={roleSheet ? [roleSheet.role] : []}
        onSelect={(value) => {
          const member = roleSheet;
          setRoleSheet(null);
          if (!member) return;
          if (value === "remove") confirmRemove(member);
          else if (value !== member.role) void run(() => updateMemberRole(orgId ?? "", member.id, value as OrgRole));
        }}
        onClose={() => setRoleSheet(null)}
      />
    </SettingsPage>
  );
}
