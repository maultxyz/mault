import { ShareLinkDetails } from "@/components/share-link-details";
import { Callout } from "@/components/callout";
import { ShareLinkForm } from "@/components/share-link-form";
import { Button } from "@/components/ui/button";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useShareLinks } from "@/features/share-links/api/use-share-links";
import { useShareLinkLengths } from "@/features/share-links/api/use-share-link-lengths";
import { ShareLinkList } from "@/features/share-links/components/share-link-list";
import { SharedCardLinkList } from "@/features/share-links/components/shared-card-link-list";
import { ViewTabs } from "@/components/view-tabs";
import { shareLinkDisplayUrl, shareLinkUrl } from "@/features/share-links/lib/share-link-paths";
import { SHARE_LINKS_QUERY_KEY } from "@/lib/constants/share-links";
import type {
  ShareLinkDetailsData,
  ShareLinkDialogProps,
  ShareLinkDialogTab,
  ShareLinkDialogView,
} from "@/lib/interfaces/share-links";
import { toast } from "@/lib/toast";
import {
  monitorLinkSchema,
  type MonitorLinkFormValues,
} from "@/schemas/monitor-link.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DEFAULT_SHARE_LINK_PURPOSE,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
  chosenShareLinkHours,
  shareLinkHourOptions,
  ShareLinkCreationRateLimitedError,
  ShareLinkLimitReachedError,
  type OrgShareLink,
} from "@magic-vault/shared";
import { DeleteDialog } from "@/components/delete-dialog";
import { IconLoader2, IconPlus } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

function formDefaultValues(expiresInDays: number): MonitorLinkFormValues {
  return {
    purpose: DEFAULT_SHARE_LINK_PURPOSE,
    expiresInDays: String(expiresInDays),
    expiresInHours: "",
    showPrices: DEFAULT_SHARE_LINK_SHOWS_PRICES,
    showsScans: DEFAULT_SHARE_LINK_SHOWS_SCANS,
    showsStats: DEFAULT_SHARE_LINK_SHOWS_STATS,
    requireGuestContact: DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
    requireGuestAccount: DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
    label: "",
    isPublic: false,
  };
}

function detailsOf(link: OrgShareLink): ShareLinkDetailsData {
  return {
    guid: link.guid,
    url: shareLinkUrl(link),
    displayUrl: shareLinkDisplayUrl(link),
    expiresAt: link.expiresAt,
    purpose: link.purpose,
    showsPrices: link.showsPrices,
    showsScans: link.showsScans,
    showsStats: link.showsStats !== false,
  };
}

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
  const formId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const viewChangedRef = useRef(false);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const [view, setView] = useState<ShareLinkDialogView>("links");
  const [tab, setTab] = useState<ShareLinkDialogTab>("links");
  const showsSharedCards = view === "links" && tab === "cards" && !!sharedCardsCollectionGuid;
  const [details, setDetails] = useState<ShareLinkDetailsData | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);
  const [isRevokeAllConfirmOpen, setIsRevokeAllConfirmOpen] = useState(false);
  const queryClient = useQueryClient();
  const { links, isLoading: isLoadingLinks, revoke } = useShareLinks(subjectGuid);
  const [isReusingTradeLink, setIsReusingTradeLink] = useState(false);
  const hasStartedTradeLinkRef = useRef(false);
  const { lengths, defaultExpiryDays } = useShareLinkLengths();

  const form = useForm<MonitorLinkFormValues>({
    resolver: zodResolver(monitorLinkSchema),
    defaultValues: formDefaultValues(defaultExpiryDays),
  });

  const startNewTradeLink = () => {
    form.reset({ ...formDefaultValues(defaultExpiryDays), purpose: "trade" });
    setIsReusingTradeLink(false);
    showView("new");
  };

  useEffect(() => {
    if (!open || !startsWithNewTradeLink || isLoadingLinks) return;
    if (hasStartedTradeLinkRef.current) return;
    hasStartedTradeLinkRef.current = true;
    const existingTradeLink = links.find((link) => link.purpose === "trade");
    if (existingTradeLink) {
      setDetails(detailsOf(existingTradeLink));
      setIsReusingTradeLink(true);
      setView("link");
      return;
    }
    form.reset({ ...formDefaultValues(defaultExpiryDays), purpose: "trade" });
    setView("new");
  }, [open, startsWithNewTradeLink, isLoadingLinks, links, form, defaultExpiryDays]);

  useEffect(() => {
    if (!viewChangedRef.current) return;
    headingRef.current?.focus();
  }, [view]);

  const showView = (nextView: ShareLinkDialogView) => {
    viewChangedRef.current = true;
    setView(nextView);
  };

  const handleOpenChange = (isOpen: boolean) => {
    setUncontrolledOpen(isOpen);
    onOpenChange?.(isOpen);
    if (!isOpen) {
      viewChangedRef.current = false;
      hasStartedTradeLinkRef.current = false;
      setIsReusingTradeLink(false);
      setView("links");
      setTab("links");
      setDetails(null);
      form.reset(formDefaultValues(defaultExpiryDays));
    }
  };

  const startNewLink = () => {
    form.reset(formDefaultValues(defaultExpiryDays));
    showView("new");
  };

  const showLink = (link: OrgShareLink) => {
    setDetails(detailsOf(link));
    showView("link");
  };

  const handleCreate = async (values: MonitorLinkFormValues) => {
    try {
      const created = await createLink({
        purpose: values.purpose,
        expiresInDays: Number(values.expiresInDays),
        expiresInHours: chosenShareLinkHours(
          shareLinkHourOptions(lengths, values.purpose),
          values.expiresInHours ? Number(values.expiresInHours) : null,
        ),
        showPrices: values.showPrices,
        showsScans: values.showsScans,
        showsStats: values.showsStats,
        requireGuestContact: values.requireGuestContact,
        requireGuestAccount: values.requireGuestAccount,
        label: values.label,
        isPublic: values.isPublic,
      });
      void queryClient.invalidateQueries({ queryKey: SHARE_LINKS_QUERY_KEY });
      setDetails({
        guid: created.guid,
        url: created.url,
        displayUrl: created.displayUrl,
        expiresAt: created.expiresAt,
        purpose: values.purpose,
        showsPrices: values.showPrices,
        showsScans: values.showsScans,
        showsStats: values.showsStats,
      });
      showView("link");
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
      setDetails(null);
      showView("links");
    } catch {
      toast.error(t("shareLink.revokeFailed"));
    } finally {
      setIsRevokingAll(false);
    }
  };

  const handleRevokeShownLink = () => {
    if (!details?.guid) return;
    revoke.mutate(details.guid, {
      onSuccess: () => {
        setDetails(null);
        showView("links");
      },
    });
  };

  const isSubmitting = form.formState.isSubmitting;
  const isRevokingShownLink =
    revoke.isPending && !!details?.guid && revoke.variables === details.guid;
  const viewHeading =
    view === "new"
      ? tShareLinks("newLink")
      : view === "link"
        ? tShareLinks("linkHeading")
        : showsSharedCards
          ? tShareLinks("sharedCards")
          : tShareLinks("activeLinks");

  const newLinkButton = (
    <Button type="button" onClick={startNewLink}>
      <IconPlus />
      {tShareLinks("newLink")}
    </Button>
  );

  const footer = showsSharedCards ? (
    <Button variant="outline" onClick={() => handleOpenChange(false)}>
      {t("shareLink.close")}
    </Button>
  ) : view === "new" ? (
      <>
        <Button variant="outline" onClick={() => showView("links")}>
          {tShareLinks("back")}
        </Button>
        <Button type="submit" form={formId} disabled={isSubmitting}>
          {isSubmitting && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
          {t("shareLink.create")}
        </Button>
      </>
    ) : view === "link" ? (
      <>
        {details?.guid && (
          <Button
            variant="destructive"
            className="md:mr-auto"
            onClick={handleRevokeShownLink}
            disabled={isRevokingShownLink}
          >
            {isRevokingShownLink && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {tShareLinks("revoke")}
          </Button>
        )}
        <Button variant="outline" onClick={() => showView("links")}>
          {tShareLinks("backToLinks")}
        </Button>
      </>
    ) : (
      <>
        {links.length > 0 && (
          <Button
            variant="destructive"
            className="md:mr-auto"
            onClick={() => setIsRevokeAllConfirmOpen(true)}
            disabled={isRevokingAll}
          >
            {isRevokingAll && <IconLoader2 className="animate-spin motion-reduce:animate-none" />}
            {t("shareLink.revokeAll")}
          </Button>
        )}
        <Button variant="outline" onClick={() => handleOpenChange(false)}>
          {t("shareLink.close")}
        </Button>
        {links.length > 0 && newLinkButton}
      </>
    );

  return (
    <>
    <DynamicDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      trigger={renderTrigger?.(links.length)}
      footer={footer}
      footerClassName="flex-col-reverse md:flex-row"
    >
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <div className="flex flex-col gap-3 md:gap-2 py-0.5">
          {sharedCardsCollectionGuid && view === "links" && (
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
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-control font-medium outline-none"
          >
            {viewHeading}
          </h3>
          {showsSharedCards && sharedCardsCollectionGuid && (
            <SharedCardLinkList collectionGuid={sharedCardsCollectionGuid} />
          )}
          {view === "links" && !showsSharedCards && (
            <ShareLinkList
              subjectGuid={subjectGuid}
              onShowQr={showLink}
              emptyAction={newLinkButton}
            />
          )}
          {view === "new" && (
            <ShareLinkForm
              formId={formId}
              form={form}
              onSubmit={handleCreate}
              canHideStats={canHideStats}
            />
          )}
          {view === "link" && details && isReusingTradeLink && (
            <Callout
              variant="info"
              action={
                <Button variant="outline" onClick={startNewTradeLink}>
                  <IconPlus />
                  {tShareLinks("makeNewTradeLink")}
                </Button>
              }
            >
              {tShareLinks("existingTradeLink")}
            </Callout>
          )}
          {view === "link" && details && <ShareLinkDetails details={details} />}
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
