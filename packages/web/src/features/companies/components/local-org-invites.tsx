import { keyboardScrollable } from "@/lib/keyboard-scrollable";
import { EmptyState } from "@/components/empty-state";
import { DeleteDialog } from "@/components/delete-dialog";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrgLocal } from "@/features/companies/api/use-organization.local";
import { apiGet } from "@/lib/api/client";
import { localDelete, localPost } from "@/lib/auth/local-api";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconCopy,
  IconMailForward,
  IconMailPlus,
  IconPlus,
} from "@tabler/icons-react";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "@/lib/toast";
import type { LocalOrgInvitation } from "@/lib/interfaces/auth";
import { copyWithToast } from "@/lib/clipboard";
import {
  organizationInviteFormSchema,
  type OrganizationInviteFormValues,
} from "@magic-vault/shared";
import { appLocale } from "@/lib/format";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(appLocale(), {
    month: "short",
    day: "numeric",
  });
}

export function LocalOrgInvites() {
  const { t } = useTranslation("companies");
  const { activeOrg } = useOrgLocal();
  const [invites, setInvites] = useState<LocalOrgInvitation[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<LocalOrgInvitation | null>(null);
  const [newInviteUrl, setNewInviteUrl] = useState<string | null>(null);
  const [newInviteEmailSent, setNewInviteEmailSent] = useState(false);

  const canManage = activeOrg?.role === "owner" || activeOrg?.role === "admin";

  const form = useForm<OrganizationInviteFormValues>({
    resolver: zodResolver(organizationInviteFormSchema),
    defaultValues: { email: "", role: "member" },
  });

  const load = useCallback(async () => {
    if (!canManage) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const res = await apiGet<{ success: boolean; data?: LocalOrgInvitation[] }>(
        "/api/local-auth/invites",
      );
      setInvites((res.data ?? []).filter((i) => i.status === "pending"));
    } catch {
      toast.error(t("invites.loadFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [canManage, t]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleInvite({ email, role }: OrganizationInviteFormValues) {
    try {
      const res = await localPost<{
        success: boolean;
        data?: { inviteUrl: string | null; emailSent: boolean };
        message?: string;
      }>("/api/local-auth/invites", { email, role });
      if (!res.success || !res.data) {
        throw new Error(res.message ?? t("invites.createFailed"));
      }
      form.reset();
      setShowInvite(false);
      setNewInviteUrl(res.data.inviteUrl);
      setNewInviteEmailSent(res.data.emailSent);
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : t("invites.createFailed"));
    }
  }

  async function handleRevoke() {
    if (!revokeTarget) return;
    try {
      const res = await localDelete<{ success: boolean; message?: string }>(
        `/api/local-auth/invites/${revokeTarget.id}`,
      );
      if (!res.success)
        throw new Error(res.message ?? t("invites.revokeFailed"));
      toast.success(t("invites.revoked"));
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : t("invites.revokeFailed"));
    } finally {
      setRevokeTarget(null);
    }
  }

  function copyInviteUrl() {
    if (!newInviteUrl) return;
    void copyWithToast(
      newInviteUrl,
      t("invites.copied"),
      t("invites.copyFailed"),
    );
  }

  if (!canManage) {
    return (
      <p className="text-xs text-foreground/70">
        {t("invites.membersOnly")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 md:gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-foreground/70">
          {t("invites.description")}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowInvite(true)}
        >
          <IconPlus size={14} />
          {t("invite")}
        </Button>
      </div>

      {isLoading && <DividedRowsSkeleton rows={2} />}

      {!isLoading && invites?.length === 0 && (
        <EmptyState size="compact" icon={IconMailForward} title={t("invites.empty")} />
      )}

      {!isLoading && invites && invites.length > 0 && (
        <div className="flex flex-col divide-y divide-border">
          {invites.map((invite) => (
            <div
              key={invite.id}
              className="flex items-center gap-3 px-3 py-2.5 text-sm"
            >
              <IconMailPlus className="size-4 shrink-0 text-foreground/70" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{invite.email}</p>
                <p className="truncate text-xs text-foreground/70">
                  {invite.role} ·{" "}
                  {t("invites.expires", { date: formatDate(invite.expiresAt) })}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRevokeTarget(invite)}
              >
                {t("invites.revoke")}
              </Button>
            </div>
          ))}
        </div>
      )}

      <DynamicDialog
        open={showInvite}
        onOpenChange={setShowInvite}
        title={t("invites.inviteTitle")}
        description={t("invites.inviteDescription")}
        footer={
          <Button
            type="submit"
            form="invite-form"
            disabled={form.formState.isSubmitting}
            className="w-full"
          >
            {t("invite")}
          </Button>
        }
      >
        <form
          id="invite-form"
          onSubmit={form.handleSubmit(handleInvite)}
          className="flex flex-col gap-3 md:gap-2"
        >
          <Field data-invalid={!!form.formState.errors.email}>
            <FieldLabel htmlFor="invite-email">
              {t("invites.emailLabel")}
            </FieldLabel>
            <Input
              id="invite-email"
              type="email"
              placeholder={t("invites.emailPlaceholder")}
              autoFocus
              {...form.register("email")}
            />
            <FieldError errors={[form.formState.errors.email]} />
          </Field>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="invite-role">
                  {t("invites.roleLabel")}
                </FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="invite-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="member">
                      {t("roleMember")}
                    </SelectItem>
                    <SelectItem value="admin">
                      {t("roleAdmin")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
        </form>
      </DynamicDialog>

      <DynamicDialog
        open={!!newInviteUrl}
        onOpenChange={(open) => {
          if (!open) setNewInviteUrl(null);
        }}
        dismissible={false}
        title={t("invites.revealTitle")}
        description={
          newInviteEmailSent
            ? t("invites.revealDescriptionEmailed")
            : t("invites.revealDescription")
        }
        footer={
          <Button
            type="button"
            className="w-full"
            onClick={() => setNewInviteUrl(null)}
          >
            {t("invites.revealDone")}
          </Button>
        }
      >
        <div className="flex items-center gap-2 rounded-lg bg-foreground/6 p-2">
          <code ref={keyboardScrollable} className="flex-1 overflow-x-auto whitespace-nowrap text-sm">
            {newInviteUrl}
          </code>
          <Button
            aria-label={t("common:a11y.copy")}
            type="button"
            variant="outline"
            size="icon"
            onClick={copyInviteUrl}
          >
            <IconCopy size={14} />
          </Button>
        </div>
      </DynamicDialog>

      <DeleteDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title={t("invites.revokeConfirmTitle")}
        description={t("invites.revokeConfirmDescription")}
        confirm={{ type: "simple" }}
        confirmLabel={t("invites.revoke")}
        onConfirm={handleRevoke}
      />
    </div>
  );
}
