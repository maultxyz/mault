import { keyboardScrollable } from "@/lib/keyboard-scrollable";
import { PlanNotice } from "@/components/plan-notice";
import { Callout } from "@/components/callout";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import {
  SettingsSection,
  SettingsSections,
} from "@/components/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { Switch } from "@/components/ui/switch";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useOrgApiKeys } from "@/features/integrations/api/use-org-api-keys";
import { ManapoolConnectionSection } from "@/features/integrations/components/manapool-connection-section";
import { StatsSyncConnectionSection } from "@/features/integrations/components/stats-sync-connection-section";
import { StatsSyncKeySection } from "@/features/integrations/components/stats-sync-key-section";
import { WebhooksSection } from "@/features/integrations/components/webhooks-section";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { API_REFERENCE_URL } from "@/lib/constants/links";
import { PUBLIC_API_DOCS_URL } from "@magic-vault/shared";
import {
  type OrgApiKey,
  orgApiKeyFormSchema,
  type OrgApiKeyFormValues,
} from "@magic-vault/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconApi,
  IconCopy,
  IconExternalLink,
  IconKey,
  IconLoader2,
  IconPlus,
  IconTerminal2,
} from "@tabler/icons-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { copyWithToast } from "@/lib/clipboard";
import { formatShortDate } from "@/lib/format";

export function ApiKeysIntegration() {
  const { t } = useTranslation("integrations");
  const { keys, canManage, isLocked, isLoading, isError, refetch, create, revoke } =
    useOrgApiKeys();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const isManapoolReleased = useFeatureFlag("manapoolSync");
  const canCreateCollections = useFeatureFlag("apiCollectionCreation");
  const [showCreate, setShowCreate] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<OrgApiKey | null>(null);
  const [newRawKey, setNewRawKey] = useState<string | null>(null);

  const form = useForm<OrgApiKeyFormValues>({
    resolver: zodResolver(orgApiKeyFormSchema),
    defaultValues: { name: "", allowWrite: false },
  });

  async function handleCreate(values: OrgApiKeyFormValues) {
    const created = await create
      .mutateAsync({
        name: values.name,
        scope: values.allowWrite ? "read_write" : "read",
      })
      .catch(() => null);
    if (!created) return;
    form.reset();
    setShowCreate(false);
    setNewRawKey(created.rawKey);
  }

  function copyNewKey() {
    if (!newRawKey) return;
    void copyWithToast(newRawKey, t("apiKeys.copied"), t("apiKeys.copyFailed"));
  }

  return (
    <div className="flex flex-col gap-6 md:gap-2">
      <div className="flex items-center gap-3 max-md:hidden">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <IconApi size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-base font-semibold">
            {t("api.heading")}
          </h2>
          <p className="truncate text-sm text-foreground/70">
            {t("api.subtitle")}
          </p>
        </div>
        {API_REFERENCE_URL && (
          <Button
            variant="outline"
            nativeButton={false}
            render={
              <a
                href={API_REFERENCE_URL}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <IconTerminal2 />
            {t("apiKeys.reference")}
          </Button>
        )}
        <Button
          variant="outline"
          nativeButton={false}
          render={
            <a
              href={PUBLIC_API_DOCS_URL}
              target="_blank"
              rel="noopener noreferrer"
            />
          }
        >
          {t("apiKeys.docs")}
          <IconExternalLink />
        </Button>
      </div>

      <SettingsSections>
        <SettingsSection
          heading={t("apiKeys.heading")}
          description={t("apiKeys.description")}
          action={
            canManage &&
            !isLocked && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCreate(true)}
              >
                <IconPlus />
                {t("apiKeys.create")}
              </Button>
            )
          }
        >
          {isLocked && (
            <PlanNotice
              message={t("apiKeys.upgrade")}
              linkLabel={t("apiKeys.upgradeLink")}
            />
          )}
          {!canManage && !isLoading && !isError && (
            <Callout variant="neutral">{t("apiKeys.managersOnly")}</Callout>
          )}
          {isError && (
            <LoadErrorCallout
              message={t("apiKeys.loadFailed")}
              onRetry={() => void refetch()}
            />
          )}

          {isLoading && <DividedRowsSkeleton rows={2} hasTitleBadge />}

          {!isLoading && !isError && keys.length === 0 && (
            <EmptyState
              size="compact"
              icon={IconKey}
              title={t("apiKeys.empty")}
            />
          )}

          {!isLoading && keys.length > 0 && (
            <div className="flex flex-col divide-y divide-border">
              {keys.map((key) => (
                <div
                  key={key.guid}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm"
                >
                  <IconKey className="size-4 shrink-0 text-foreground/70" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate font-medium">{key.name}</p>
                      <Badge variant="outline">
                        {key.scope === "read_write"
                          ? t("apiKeys.readWrite")
                          : t("apiKeys.readOnly")}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-foreground/70">
                      <code>{key.keyPrefix}···</code>
                      {" · "}
                      {t("apiKeys.createdBy", {
                        name: key.createdBy,
                        date: formatShortDate(key.createdAt),
                      })}
                      {" · "}
                      {key.lastUsedAt
                        ? t("apiKeys.lastUsed", {
                            date: formatShortDate(key.lastUsedAt),
                          })
                        : t("apiKeys.neverUsed")}
                    </p>
                  </div>
                  {canManage && (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={
                        revoke.isPending && revoke.variables === key.guid
                      }
                      onClick={() => setRevokeTarget(key)}
                    >
                      {revoke.isPending && revoke.variables === key.guid && (
                        <IconLoader2 className="animate-spin" />
                      )}
                      {t("apiKeys.revoke")}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </SettingsSection>
        <WebhooksSection />
        {canListOnMarketplaces && isManapoolReleased && (
          <ManapoolConnectionSection />
        )}
        {IS_HOSTED_INSTANCE ? (
          <StatsSyncKeySection />
        ) : (
          <StatsSyncConnectionSection />
        )}
      </SettingsSections>

      <DynamicDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        title={t("apiKeys.createTitle")}
        description={t("apiKeys.createDescription")}
        footer={
          <Button
            type="submit"
            form="create-org-api-key-form"
            disabled={form.formState.isSubmitting}
            className="w-full"
          >
            {form.formState.isSubmitting && (
              <IconLoader2 className="animate-spin" />
            )}
            {t("apiKeys.create")}
          </Button>
        }
      >
        <form
          id="create-org-api-key-form"
          className="flex flex-col gap-4 md:gap-2"
          onSubmit={form.handleSubmit(handleCreate)}
        >
          <Field data-invalid={!!form.formState.errors.name}>
            <FieldLabel htmlFor="org-api-key-name">
              {t("apiKeys.nameLabel")}
            </FieldLabel>
            <Input
              id="org-api-key-name"
              placeholder={t("apiKeys.namePlaceholder")}
              autoFocus
              {...form.register("name")}
            />
            <FieldError errors={[form.formState.errors.name]} />
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="org-api-key-write">
                {t("apiKeys.writeLabel")}
              </FieldLabel>
              <FieldDescription>
                {t(
                  canCreateCollections
                    ? "apiKeys.writeDescriptionWithCollections"
                    : "apiKeys.writeDescription",
                )}
              </FieldDescription>
            </FieldContent>
            <Controller
              control={form.control}
              name="allowWrite"
              render={({ field }) => (
                <Switch
                  id="org-api-key-write"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </Field>
        </form>
      </DynamicDialog>

      <DynamicDialog
        open={!!newRawKey}
        onOpenChange={(open) => {
          if (!open) setNewRawKey(null);
        }}
        dismissible={false}
        title={t("apiKeys.revealTitle")}
        description={t("apiKeys.revealDescription")}
        footer={
          <div className="flex w-full flex-col gap-1.5">
            {API_REFERENCE_URL && (
              <Button
                variant="outline"
                className="w-full"
                nativeButton={false}
                render={
                  <a
                    href={API_REFERENCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <IconTerminal2 />
                {t("apiKeys.tryIt")}
                <IconExternalLink />
              </Button>
            )}
            <Button
              type="button"
              className="w-full"
              onClick={() => setNewRawKey(null)}
            >
              {t("apiKeys.revealDone")}
            </Button>
          </div>
        }
      >
        <div className="flex items-center gap-2 rounded-lg bg-foreground/6 p-2">
          <code ref={keyboardScrollable} className="flex-1 overflow-x-auto whitespace-nowrap text-sm">
            {newRawKey}
          </code>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t("apiKeys.copy")}
            onClick={copyNewKey}
          >
            <IconCopy />
          </Button>
        </div>
      </DynamicDialog>

      <DeleteDialog
        open={!!revokeTarget}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title={t("apiKeys.revokeConfirmTitle")}
        description={t("apiKeys.revokeConfirmDescription")}
        confirm={{ type: "simple" }}
        confirmLabel={t("apiKeys.revoke")}
        onConfirm={() => {
          if (revokeTarget) revoke.mutate(revokeTarget.guid);
          setRevokeTarget(null);
        }}
      />
    </div>
  );
}
