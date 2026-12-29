import { PlanNotice } from "@/components/plan-notice";
import { DISCARD_RESET_OPTIONS } from "@/lib/constants/forms";
import { Callout } from "@/components/callout";
import { useImpersonation } from "@/hooks/use-impersonation";
import { DeleteDialog } from "@/components/delete-dialog";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { SaveBar } from "@/components/save-bar";
import { SELECT_SKELETON_TRAILING } from "@/lib/constants/skeletons";
import { Button } from "@/components/ui/button";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useEmployeeTitles } from "@/features/business/api/use-employee-titles";
import { useBilling } from "@/features/billing/api/use-billing";
import { apiDelete } from "@/lib/api/client";
import { neon } from "@/lib/auth/client";
import {
  memberRolesSchema,
  type MemberRolesFormValues,
} from "@/schemas/companies.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconTrash } from "@tabler/icons-react";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import {
  organizationDeletionCancelsSubscription,
  organizationInviteFormSchema,
  type OrganizationInviteFormValues,
  organizationNameFormSchema,
  type OrganizationNameFormValues,
  type OrgRole,
} from "@magic-vault/shared";
import type { OrgSettingsProps } from "@/lib/interfaces/companies";

export function OrgSettings(props: OrgSettingsProps) {
  const { t } = useTranslation("common");
  const { isImpersonating } = useImpersonation();
  if (isImpersonating) {
    return <Callout>{t("impersonation.organizationBlocked")}</Callout>;
  }
  return <OwnOrgSettings {...props} />;
}

function OwnOrgSettings({ part = "all" }: OrgSettingsProps) {
  const showsName = part === "all" || part === "name";
  const showsMembers = part === "all" || part === "members";
  const showsDangerZone = part === "all" || part === "dangerZone";
  const { t } = useTranslation("companies");
  const ROLE_LABELS: Record<OrgRole, string> = {
    owner: t("orgSettings.roleOwner"),
    admin: t("roleAdmin"),
    member: t("roleMember"),
  };
  const { refetch: refetchOrgs } = neon.auth.useListOrganizations();
  const {
    data: activeOrg,
    isPending: isActiveOrgPending,
    refetch: refetchActive,
  } = neon.auth.useActiveOrganization();
  const { data: activeMember } = neon.auth.useActiveMember();

  const myRole = activeMember?.role as OrgRole | undefined;
  const canManage = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  const { isAvailable: hasEmployeeTitles, titleNameOf } = useEmployeeTitles();
  const { billing } = useBilling();
  const deletionCancelsSubscription = organizationDeletionCancelsSubscription(billing);

  const [deleteOrgOpen, setDeleteOrgOpen] = useState(false);
  const [cancelInviteTarget, setCancelInviteTarget] = useState<string | null>(
    null,
  );
  const [removeMemberTarget, setRemoveMemberTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const renameForm = useForm<OrganizationNameFormValues>({
    resolver: zodResolver(organizationNameFormSchema),
    defaultValues: { name: "" },
  });

  const memberRoles = useMemo<MemberRolesFormValues>(
    () => ({
      roles: Object.fromEntries(
        (activeOrg?.members ?? []).map((m) => [m.id, m.role as OrgRole]),
      ),
    }),
    [activeOrg?.members],
  );
  const rolesForm = useForm<MemberRolesFormValues>({
    resolver: zodResolver(memberRolesSchema),
    values: memberRoles,
    resetOptions: { keepDirtyValues: true },
  });
  const isDirty =
    renameForm.formState.isDirty || rolesForm.formState.isDirty;
  const isSaving =
    renameForm.formState.isSubmitting || rolesForm.formState.isSubmitting;

  const inviteForm = useForm<OrganizationInviteFormValues>({
    resolver: zodResolver(organizationInviteFormSchema),
    defaultValues: { email: "", role: "member" },
  });

  async function handleRename({ name }: OrganizationNameFormValues) {
    if (!activeOrg) return;
    try {
      const { error } = await neon.auth.organization.update({
        organizationId: activeOrg.id,
        data: { name },
      });
      if (error) throw new Error(error.message);
      renameForm.reset();
      await refetchActive();
      toast.success(t("orgSettings.organizationRenamed"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : t("orgSettings.failedToRename"),
      );
    }
  }

  async function handleInvite({ email, role }: OrganizationInviteFormValues) {
    if (!activeOrg) return;
    try {
      const { error } = await neon.auth.organization.inviteMember({
        email,
        role,
        organizationId: activeOrg.id,
      });
      if (error) throw new Error(error.message);
      inviteForm.reset();
      await refetchActive();
      toast.success(t("orgSettings.inviteSent"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : t("orgSettings.failedToSendInvite"),
      );
    }
  }

  async function handleCancelInvite() {
    const invitationId = cancelInviteTarget;
    if (!invitationId) return;
    try {
      const { error } = await neon.auth.organization.cancelInvitation({
        invitationId,
      });
      if (error) throw new Error(error.message);
      setCancelInviteTarget(null);
      await refetchActive();
      toast.success(t("orgSettings.inviteCancelled"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : t("orgSettings.failedToCancelInvite"),
      );
    }
  }

  async function handleSaveRoles(draft: MemberRolesFormValues) {
    if (!activeOrg) return;
    const changed = activeOrg.members.filter(
      (m) => draft.roles[m.id] && draft.roles[m.id] !== m.role,
    );
    let failed = false;
    for (const member of changed) {
      try {
        const { error } = await neon.auth.organization.updateMemberRole({
          memberId: member.id,
          role: draft.roles[member.id],
          organizationId: activeOrg.id,
        });
        if (error) throw new Error(error.message);
      } catch (e: unknown) {
        failed = true;
        toast.error(
          e instanceof Error ? e.message : t("orgSettings.failedToUpdateRole"),
        );
      }
    }
    await refetchActive();
    if (!failed) rolesForm.reset(draft);
  }

  async function handleSave() {
    if (renameForm.formState.isDirty) {
      await renameForm.handleSubmit(handleRename)();
    }
    if (rolesForm.formState.isDirty) {
      await rolesForm.handleSubmit(handleSaveRoles)();
    }
  }

  function handleDiscard() {
    renameForm.reset();
    rolesForm.reset(memberRoles, DISCARD_RESET_OPTIONS);
  }

  async function handleRemoveMember() {
    if (!removeMemberTarget) return;
    try {
      const { error } = await neon.auth.organization.removeMember({
        memberIdOrEmail: removeMemberTarget.id,
        organizationId: activeOrg!.id,
      });
      if (error) throw new Error(error.message);
      setRemoveMemberTarget(null);
      await refetchActive();
      toast.success(t("orgSettings.memberRemoved"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : t("orgSettings.failedToRemoveMember"),
      );
    }
  }

  async function handleDelete() {
    if (!activeOrg) return;
    try {
      await apiDelete("/api/org-settings/data");
      const { error } = await neon.auth.organization.delete({
        organizationId: activeOrg.id,
      });
      if (error) throw new Error(error.message);
      await refetchOrgs();
      toast.success(t("orgSettings.organizationDeleted"));
    } catch (e: unknown) {
      toast.error(
        e instanceof Error ? e.message : t("orgSettings.failedToDelete"),
      );
    }
  }

  const pendingInvites =
    activeOrg?.invitations?.filter((i) => i.status === "pending") ?? [];
  const memberLimit = billing?.maxMembersPerOrg ?? null;
  const seatsInUse = (activeOrg?.members.length ?? 0) + pendingInvites.length;
  const atMemberLimit = memberLimit != null && seatsInUse >= memberLimit;

  return (
    <>
      <div className="flex flex-col gap-6 md:gap-2">
        {!activeOrg && isActiveOrgPending && (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-40" />
              </div>
              <Skeleton className="h-11 w-full rounded-lg md:h-7" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex h-5 items-center">
                <Skeleton className="h-3.5 w-24" />
              </div>
              <DividedRowsSkeleton
                leading="none"
                trailing={SELECT_SKELETON_TRAILING}
                rowClassName="px-3 py-2"
              />
            </div>
          </>
        )}

        {!activeOrg && !isActiveOrgPending && (
          <p className="text-xs text-foreground/70">
            {t("orgSettings.noOrgSelected")}
          </p>
        )}

        {activeOrg && (
          <>
            {showsName && canManage && (
              <>
                <form
                  id="org-rename-form"
                  onSubmit={renameForm.handleSubmit(handleRename)}
                  className="flex flex-col gap-2"
                >
                  <h3
                    id="org-rename-heading"
                    className="font-heading text-sm font-semibold"
                  >
                    {t("orgSettings.renameHeading", { name: activeOrg.name })}
                  </h3>
                  <Field data-invalid={!!renameForm.formState.errors.name}>
                    <Input
                      aria-labelledby="org-rename-heading"
                      placeholder={activeOrg.name}
                      aria-invalid={!!renameForm.formState.errors.name}
                      {...renameForm.register("name")}
                    />
                    <FieldError errors={[renameForm.formState.errors.name]} />
                  </Field>
                </form>
              </>
            )}
            {(showsName || showsMembers) && canManage && (
              <>
                <SaveBar
                  show={isDirty}
                  isSaving={isSaving}
                  onSave={() => void handleSave()}
                  onDiscard={handleDiscard}
                />
                <UnsavedChangesGuard
                  isDirty={isDirty}
                  onDiscard={handleDiscard}
                />
              </>
            )}

            {showsMembers && (
            <div className="flex flex-col gap-2">
              <h3 className="font-heading text-sm font-semibold">
                {t("orgSettings.membersHeading")}
              </h3>
              <div className="flex flex-col divide-y divide-border">
                {activeOrg.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 px-3 py-2 text-sm"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">
                        {m.user.name || m.user.email}
                      </p>
                      {(m.user.name || titleNameOf(m.userId)) && (
                        <p className="text-xs text-foreground/70 truncate">
                          {[m.user.name && m.user.email, titleNameOf(m.userId)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                    {canManage && m.role !== "owner" ? (
                      <Controller
                        control={rolesForm.control}
                        name={`roles.${m.id}`}
                        render={({ field }) => (
                          <Select
                            value={field.value ?? m.role}
                            disabled={isSaving}
                            onValueChange={(role) =>
                              role && field.onChange(role as OrgRole)
                            }
                          >
                            <SelectTrigger
                              className="w-28 shrink-0"
                              aria-label={t("orgSettings.memberRoleLabel", {
                                name: m.user.name || m.user.email,
                              })}
                            >
                              <SelectValue>
                                {ROLE_LABELS[(field.value ?? m.role) as OrgRole]}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">
                                {t("roleAdmin")}
                              </SelectItem>
                              <SelectItem value="member">
                                {t("roleMember")}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      />
                    ) : (
                      <span className="text-xs text-foreground/70 shrink-0">
                        {ROLE_LABELS[m.role as OrgRole]}
                      </span>
                    )}
                    {isOwner && m.role !== "owner" && (
                      <Button
                        aria-label={t("common:a11y.removeMember", { name: m.user.name || m.user.email })}
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setRemoveMemberTarget({
                            id: m.id,
                            name: m.user.name || m.user.email,
                          })
                        }
                      >
                        <IconTrash />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              {hasEmployeeTitles && (
                <p className="text-xs text-foreground/70">
                  <Link to={SETTINGS_PATHS.business} className="text-primary underline underline-offset-2">
                    {t("orgSettings.employeeTitlesLink")}
                  </Link>
                </p>
              )}
            </div>
            )}

            {showsMembers && canManage && (
              <div className="flex flex-col gap-3 md:gap-2">
                <h3 className="font-heading text-sm font-semibold">
                  {t("orgSettings.inviteMemberHeading")}
                </h3>
                {atMemberLimit && (
                  <PlanNotice
                    message={t("orgSettings.memberLimitReached", {
                      count: memberLimit ?? 0,
                    })}
                    linkLabel={t("orgSettings.memberLimitUpgrade")}
                  />
                )}
                <form
                  onSubmit={inviteForm.handleSubmit(handleInvite)}
                  className="flex items-start gap-2"
                >
                  <Field
                    data-invalid={!!inviteForm.formState.errors.email}
                    className="flex-1"
                  >
                    <Input
                      type="email"
                      aria-label={t("orgSettings.emailPlaceholder")}
                      placeholder={t("orgSettings.emailPlaceholder")}
                      aria-invalid={!!inviteForm.formState.errors.email}
                      {...inviteForm.register("email")}
                    />
                    <FieldError errors={[inviteForm.formState.errors.email]} />
                  </Field>
                  <Controller
                    control={inviteForm.control}
                    name="role"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger
                          className="w-28 shrink-0"
                          aria-label={t("invites.roleLabel")}
                        >
                          <SelectValue>
                            {ROLE_LABELS[field.value as OrgRole]}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">
                            {t("roleAdmin")}
                          </SelectItem>
                          <SelectItem value="member">
                            {t("roleMember")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Button
                    type="submit"
                    disabled={
                      inviteForm.formState.isSubmitting || atMemberLimit
                    }
                  >
                    {inviteForm.formState.isSubmitting
                      ? t("orgSettings.sending")
                      : t("invite")}
                  </Button>
                </form>

                {pendingInvites.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <p className="text-xs text-foreground/70">
                      {t("orgSettings.pendingInvites")}
                    </p>
                    <div className="flex flex-col divide-y divide-border">
                      {pendingInvites.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center gap-2 px-3 py-1.5 text-xs"
                        >
                          <span className="flex-1 text-foreground/70 truncate">
                            {inv.email}
                          </span>
                          <span className="text-foreground/70">
                            {ROLE_LABELS[inv.role as OrgRole] ?? inv.role}
                          </span>
                          <Button
                            aria-label={t("common:a11y.cancelInvite", { email: inv.email })}
                            variant="ghost"
                            size="icon"
                            onClick={() => setCancelInviteTarget(inv.id)}
                          >
                            <IconTrash />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {showsDangerZone && isOwner && (
              <div className="flex flex-col items-start gap-3 border-t pt-4 md:gap-2">
                <h3 className="font-heading text-sm font-semibold">
                  {t("orgSettings.dangerZoneHeading")}
                </h3>
                <p className="text-sm">
                  {t("orgSettings.deleteWarning", { name: activeOrg.name })}
                </p>
                {deletionCancelsSubscription && (
                  <p className="text-sm font-medium">
                    {t("orgSettings.deleteCancelsSubscription")}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    variant="destructive"
                    onClick={() => setDeleteOrgOpen(true)}
                  >
                    {t("orgSettings.deleteOrganization")}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <DeleteDialog
        open={!!removeMemberTarget}
        onOpenChange={(open) => {
          if (!open) setRemoveMemberTarget(null);
        }}
        title={t("orgSettings.removeMemberTitle")}
        description={t("orgSettings.removeMemberDescription", {
          name: removeMemberTarget?.name,
        })}
        confirm={{ type: "simple" }}
        onConfirm={handleRemoveMember}
      />

      <DeleteDialog
        open={!!cancelInviteTarget}
        onOpenChange={(open) => {
          if (!open) setCancelInviteTarget(null);
        }}
        title={t("invites.revokeConfirmTitle")}
        description={t("invites.revokeConfirmDescription")}
        confirm={{ type: "simple" }}
        confirmLabel={t("invites.revoke")}
        onConfirm={handleCancelInvite}
      />

      <DeleteDialog
        open={deleteOrgOpen}
        onOpenChange={setDeleteOrgOpen}
        title={t("orgSettings.deleteOrganization")}
        description={[
          t("orgSettings.deleteOrgDescription", { name: activeOrg?.name }),
          deletionCancelsSubscription && t("orgSettings.deleteCancelsSubscription"),
        ]
          .filter(Boolean)
          .join(" ")}
        confirm={{ type: "name", name: activeOrg?.name ?? "" }}
        onConfirm={handleDelete}
      />
    </>
  );
}
