import { Callout } from "@/components/callout";
import { DeleteDialog } from "@/components/delete-dialog";
import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { ShareLinkDetails } from "@/components/share-link-details";
import { ShareLinkForm } from "@/components/share-link-form";
import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { ViewTabs } from "@/components/view-tabs";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useShareLinkEditor } from "@/features/share-links/api/use-share-link-editor";
import { useShareLinkLengths } from "@/features/share-links/api/use-share-link-lengths";
import { useShareLinks } from "@/features/share-links/api/use-share-links";
import { ShareLinkBackButton } from "@/features/share-links/components/share-link-back-button";
import { ShareLinkDetailsFooter } from "@/features/share-links/components/share-link-details-footer";
import { ShareLinkEditFooter } from "@/features/share-links/components/share-link-edit-footer";
import { ShareLinkList } from "@/features/share-links/components/share-link-list";
import { ShareLinkListSkeleton } from "@/features/share-links/components/share-link-list-skeleton";
import { SharedCardLinkList } from "@/features/share-links/components/shared-card-link-list";
import { newShareLinkFormValues } from "@/features/share-links/lib/share-link-form-values";
import { shareLinkTitle } from "@/features/share-links/lib/share-link-title";
import { SHARE_LINK_DIALOG_CLASS, SHARE_LINKS_QUERY_KEY } from "@/lib/constants/share-links";
import type {
  ShareLinkDialogProps,
  ShareLinkDialogTab,
  ShareLinkDialogView,
} from "@/lib/interfaces/share-links";
import { toast } from "@/lib/toast";
import { monitorLinkSchema, type MonitorLinkFormValues } from "@/schemas/monitor-link.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  chosenShareLinkHours,
  ShareLinkCreationRateLimitedError,
  shareLinkHourOptions,
  ShareLinkLimitReachedError,
  type OrgShareLink,
  type ShareLinkPurpose,
} from "@magic-vault/shared";
import { IconLink, IconLoader2, IconPlus } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function ShareLinkDialog({
  subjectGuid,
  title,
  description,
  renderTrigger,
  open: controlledOpen,
  onOpenChange,
  revokedMessage,
  createLink,
  revokeLinks,
  sharedCardsCollectionGuid,
  startsWithNewTradeLink = false,
  canHideStats = false,
}: ShareLinkDialogProps) {
  const { t } = useTranslation("common");
  const { t: tShareLinks } = useTranslation("share-links");
  const createFormId = useId();
  const editFormId = useId();
  const titleRef = useRef<HTMLSpanElement>(null);
  const viewChangedRef = useRef(false);
  const hasChosenFirstViewRef = useRef(false);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const [chosenView, setChosenView] = useState<ShareLinkDialogView>({ name: "links" });
  const [tab, setTab] = useState<ShareLinkDialogTab>("links");
  const [isReusingTradeLink, setIsReusingTradeLink] = useState(false);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [isRevokeAllConfirmOpen, setIsRevokeAllConfirmOpen] = useState(false);
  const queryClient = useQueryClient();
  const canEditLinks = useFeatureFlag("shareLinkEditing");
  const { links, isLoading, isError, retry, revoke, addCreatedLink } = useShareLinks(subjectGuid);
  const { lengths, defaultExpiryDays } = useShareLinkLengths();

  const chosenGuid = "guid" in chosenView ? chosenView.guid : null;
  const shownLink = links.find((link) => link.guid === chosenGuid) ?? null;
  const view: ShareLinkDialogView =
    chosenGuid !== null && !shownLink ? { name: "links" } : chosenView;

  const showView = (nextView: ShareLinkDialogView) => {
    viewChangedRef.current = true;
    setChosenView(nextView);
  };
  const showLink = (link: OrgShareLink) => showView({ name: "link", guid: link.guid });
  const leaveEditing = () =>
    showView(
      chosenView.name === "edit" && chosenView.returnsTo === "link"
        ? { name: "link", guid: chosenView.guid }
        : { name: "links" },
    );

  const createForm = useForm<MonitorLinkFormValues>({
    resolver: zodResolver(monitorLinkSchema),
    defaultValues: newShareLinkFormValues(defaultExpiryDays),
  });
  const editor = useShareLinkEditor(shownLink, leaveEditing);

  const startNewLink = (purpose?: ShareLinkPurpose) => {
    createForm.reset(newShareLinkFormValues(defaultExpiryDays, purpose));
    setIsReusingTradeLink(false);
    showView({ name: "new" });
  };
  const startEditing = (link: OrgShareLink, returnsTo: "links" | "link") => {
    editor.load(link);
    showView({ name: "edit", guid: link.guid, returnsTo });
  };

  useEffect(() => {
    if (!open || isLoading || isError || hasChosenFirstViewRef.current) return;
    hasChosenFirstViewRef.current = true;
    const existingTradeLink = links.find((link) => link.purpose === "trade");
    if (startsWithNewTradeLink && existingTradeLink) {
      setIsReusingTradeLink(true);
      setChosenView({ name: "link", guid: existingTradeLink.guid });
      return;
    }
    if (!startsWithNewTradeLink && links.length > 0) return;
    createForm.reset(
      newShareLinkFormValues(defaultExpiryDays, startsWithNewTradeLink ? "trade" : undefined),
    );
    setChosenView({ name: "new" });
  }, [open, isLoading, isError, startsWithNewTradeLink, links, createForm, defaultExpiryDays]);

  useEffect(() => {
    if (viewChangedRef.current) titleRef.current?.focus();
  }, [view.name]);

  const handleOpenChange = (isOpen: boolean) => {
    setUncontrolledOpen(isOpen);
    onOpenChange?.(isOpen);
    if (isOpen) return;
    viewChangedRef.current = false;
    hasChosenFirstViewRef.current = false;
    setIsReusingTradeLink(false);
    setChosenView({ name: "links" });
    setTab("links");
  };

  const handleCreate = async (values: MonitorLinkFormValues) => {
    try {
      const created = await createLink({
        ...values,
        expiresInDays: Number(values.expiresInDays),
        expiresInHours: chosenShareLinkHours(
          shareLinkHourOptions(lengths, values.purpose),
          values.expiresInHours ? Number(values.expiresInHours) : null,
        ),
      });
      const link: OrgShareLink = {
        ...created,
        subjectName: "",
        purpose: values.purpose,
        showsPrices: values.showPrices,
        showsScans: values.showsScans,
        showsStats: values.showsStats,
        requiresGuestContact: values.requireGuestContact,
        requiresGuestAccount: values.requireGuestAccount,
        shortDomain: values.shortDomain,
        label: values.label || null,
        createdAt: new Date().toISOString(),
      };
      addCreatedLink(link);
      showLink(link);
    } catch (error) {
      toast.error(
        error instanceof ShareLinkLimitReachedError
          ? t("shareLink.limitReached", { max: error.maxShareLinks })
          : error instanceof ShareLinkCreationRateLimitedError
            ? t("shareLink.creationRateLimited", { max: error.maxShareLinksPerHour })
            : t("shareLink.createFailed"),
      );
    }
  };

  const handleRevokeAll = async () => {
    setIsRevokingAll(true);
    try {
      await revokeLinks();
      await queryClient.invalidateQueries({ queryKey: SHARE_LINKS_QUERY_KEY });
      toast.success(revokedMessage);
    } catch {
      toast.error(t("shareLink.revokeFailed"));
    } finally {
      setIsRevokingAll(false);
    }
  };

  const newLinkButton = (
    <Button type="button" onClick={() => startNewLink()}>
      <IconPlus />
      {tShareLinks("newLink")}
    </Button>
  );

  const header = {
    links: { title, description },
    new: { title: tShareLinks("newLink"), description: undefined },
    link: {
      title: shownLink ? shareLinkTitle(tShareLinks, shownLink) : title,
      description: tShareLinks("linkDescription"),
    },
    edit: { title: tShareLinks("edit"), description: tShareLinks("editDescription") },
  }[view.name];

  const isCreating = createForm.formState.isSubmitting;
  const showsSharedCards = tab === "cards" && !!sharedCardsCollectionGuid;
  const footer =
    view.name === "new" ? (
      <Button type="submit" form={createFormId} disabled={isCreating}>
        {isCreating && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
        {t("shareLink.create")}
      </Button>
    ) : view.name === "link" && shownLink ? (
      <ShareLinkDetailsFooter
        isRevoking={revoke.isPending && revoke.variables === shownLink.guid}
        onRevoke={() =>
          revoke.mutate(shownLink.guid, { onSuccess: () => showView({ name: "links" }) })
        }
        onEdit={canEditLinks ? () => startEditing(shownLink, "link") : undefined}
      />
    ) : view.name === "edit" ? (
      <ShareLinkEditFooter formId={editFormId} form={editor.form} onCancel={leaveEditing} />
    ) : showsSharedCards || links.length === 0 ? null : (
      <>
        {links.length > 1 && (
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive md:mr-auto"
            onClick={() => setIsRevokeAllConfirmOpen(true)}
            disabled={isRevokingAll}
          >
            {isRevokingAll && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {t("shareLink.revokeAll")}
          </Button>
        )}
        {newLinkButton}
      </>
    );

  return (
    <>
      <DynamicDialog
        open={open}
        onOpenChange={handleOpenChange}
        className={SHARE_LINK_DIALOG_CLASS}
        title={
          <span ref={titleRef} tabIndex={-1} className="outline-none">
            {header.title}
          </span>
        }
        headerLeading={
          view.name === "links" ? undefined : (
            <ShareLinkBackButton
              onBack={view.name === "edit" ? leaveEditing : () => showView({ name: "links" })}
            />
          )
        }
        description={header.description}
        trigger={renderTrigger?.(links.length)}
        footer={footer}
        footerClassName="flex-col-reverse md:flex-row"
      >
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          <div className="flex flex-col gap-3 py-1">
            {view.name === "links" && sharedCardsCollectionGuid && (
              <ViewTabs<ShareLinkDialogTab>
                label={tShareLinks("tabsLabel")}
                items={[
                  { key: "links", label: tShareLinks("linksTab") },
                  { key: "cards", label: tShareLinks("sharedCards") },
                ]}
                value={tab}
                onChange={setTab}
              />
            )}
            {view.name === "links" &&
              (showsSharedCards && sharedCardsCollectionGuid ? (
                <SharedCardLinkList collectionGuid={sharedCardsCollectionGuid} />
              ) : isError ? (
                <LoadErrorCallout message={tShareLinks("loadFailed")} onRetry={retry} />
              ) : isLoading ? (
                <ShareLinkListSkeleton />
              ) : links.length === 0 ? (
                <EmptyState
                  size="compact"
                  icon={IconLink}
                  title={tShareLinks("dialogEmpty")}
                  action={newLinkButton}
                />
              ) : (
                <ShareLinkList
                  links={links}
                  label={tShareLinks("activeLinks")}
                  onOpen={showLink}
                  onEdit={canEditLinks ? (link) => startEditing(link, "links") : undefined}
                />
              ))}
            {view.name === "new" && (
              <ShareLinkForm
                formId={createFormId}
                form={createForm}
                onSubmit={handleCreate}
                canHideStats={canHideStats}
              />
            )}
            {view.name === "link" && isReusingTradeLink && (
              <Callout
                variant="info"
                action={
                  <Button variant="outline" onClick={() => startNewLink("trade")}>
                    <IconPlus />
                    {tShareLinks("makeNewTradeLink")}
                  </Button>
                }
              >
                {tShareLinks("existingTradeLink")}
              </Callout>
            )}
            {view.name === "link" && shownLink && <ShareLinkDetails link={shownLink} />}
            {view.name === "edit" && (
              <ShareLinkForm
                formId={editFormId}
                form={editor.form}
                onSubmit={editor.save}
                canHideStats={canHideStats}
                isEditing
              />
            )}
          </div>
        </div>
      </DynamicDialog>
      <DeleteDialog
        open={isRevokeAllConfirmOpen}
        onOpenChange={setIsRevokeAllConfirmOpen}
        title={t("shareLink.revokeAllConfirmTitle")}
        description={t("shareLink.revokeAllConfirmDescription")}
        confirmLabel={t("shareLink.revokeAll")}
        onConfirm={() => {
          setIsRevokeAllConfirmOpen(false);
          void handleRevokeAll();
        }}
      />
    </>
  );
}
