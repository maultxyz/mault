import { EmptyState } from "@/components/empty-state";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { ShareLinkDetails } from "@/components/share-link-details";
import { ShareLinkForm } from "@/components/share-link-form";
import { DynamicDialog } from "@/components/ui/responsive-dialog";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useShareLinkEditor } from "@/features/share-links/api/use-share-link-editor";
import { useTradeShareLinks } from "@/features/share-links/api/use-share-links";
import { ShareLinkBackButton } from "@/features/share-links/components/share-link-back-button";
import { ShareLinkDetailsFooter } from "@/features/share-links/components/share-link-details-footer";
import { ShareLinkEditFooter } from "@/features/share-links/components/share-link-edit-footer";
import { ShareLinkList } from "@/features/share-links/components/share-link-list";
import { ShareLinkListSkeleton } from "@/features/share-links/components/share-link-list-skeleton";
import { SHARE_LINK_DIALOG_CLASS } from "@/lib/constants/share-links";
import type { TradeLinksDialogProps, TradeLinksDialogView } from "@/lib/interfaces/share-links";
import type { OrgShareLink } from "@magic-vault/shared";
import { IconLink } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function TradeLinksDialog({ open, onOpenChange }: TradeLinksDialogProps) {
  const { t } = useTranslation("common");
  const { t: tShareLinks } = useTranslation("share-links");
  const editFormId = useId();
  const titleRef = useRef<HTMLSpanElement>(null);
  const viewChangedRef = useRef(false);
  const canEditLinks = useFeatureFlag("shareLinkEditing");
  const { links, isLoading, isError, retry, revoke } = useTradeShareLinks(open);
  const [chosenView, setChosenView] = useState<TradeLinksDialogView>({ name: "links" });
  const chosenGuid = "guid" in chosenView ? chosenView.guid : null;
  const shownLink = links.find((link) => link.guid === chosenGuid) ?? null;
  const view: TradeLinksDialogView = shownLink ? chosenView : { name: "links" };

  const showView = (nextView: TradeLinksDialogView) => {
    viewChangedRef.current = true;
    setChosenView(nextView);
  };
  const leaveEditing = () =>
    showView(
      chosenView.name === "edit" && chosenView.returnsTo === "link"
        ? { name: "link", guid: chosenView.guid }
        : { name: "links" },
    );
  const editor = useShareLinkEditor(shownLink, leaveEditing);
  const startEditing = (link: OrgShareLink, returnsTo: "links" | "link") => {
    editor.load(link);
    showView({ name: "edit", guid: link.guid, returnsTo });
  };

  useEffect(() => {
    if (viewChangedRef.current) titleRef.current?.focus();
  }, [view.name]);

  const changeOpen = (next: boolean) => {
    if (!next) {
      viewChangedRef.current = false;
      setChosenView({ name: "links" });
    }
    onOpenChange(next);
  };

  const header = {
    links: {
      title: t("tradeOffers.tradeLinks.title"),
      description: t("tradeOffers.tradeLinks.description"),
    },
    link: {
      title: [shownLink?.label, shownLink?.subjectName].filter(Boolean).join(" · "),
      description: t("tradeOffers.tradeLinks.qrDescription"),
    },
    edit: { title: tShareLinks("edit"), description: tShareLinks("editDescription") },
  }[view.name];

  return (
    <DynamicDialog
      open={open}
      onOpenChange={changeOpen}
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
      footerClassName="flex-col-reverse md:flex-row"
      footer={
        !shownLink || view.name === "links" ? undefined : view.name === "link" ? (
          <ShareLinkDetailsFooter
            isRevoking={revoke.isPending && revoke.variables === shownLink.guid}
            onRevoke={() =>
              revoke.mutate(shownLink.guid, { onSuccess: () => showView({ name: "links" }) })
            }
            onEdit={canEditLinks ? () => startEditing(shownLink, "link") : undefined}
          />
        ) : (
          <ShareLinkEditFooter formId={editFormId} form={editor.form} onCancel={leaveEditing} />
        )
      }
    >
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
        {shownLink && view.name === "link" ? (
          <ShareLinkDetails link={shownLink} />
        ) : shownLink && view.name === "edit" ? (
          <ShareLinkForm
            formId={editFormId}
            form={editor.form}
            onSubmit={editor.save}
            canHideStats={shownLink.kind === "collection"}
            isEditing
          />
        ) : isError ? (
          <LoadErrorCallout message={t("tradeOffers.tradeLinks.loadFailed")} onRetry={retry} />
        ) : isLoading ? (
          <ShareLinkListSkeleton />
        ) : links.length === 0 ? (
          <EmptyState
            size="compact"
            icon={IconLink}
            title={t("tradeOffers.tradeLinks.emptyTitle")}
            description={t("tradeOffers.tradeLinks.emptyDescription")}
          />
        ) : (
          <ShareLinkList
            links={links}
            label={t("tradeOffers.tradeLinks.title")}
            showsSubject
            onOpen={(link) => showView({ name: "link", guid: link.guid })}
            onEdit={canEditLinks ? (link) => startEditing(link, "links") : undefined}
          />
        )}
      </div>
    </DynamicDialog>
  );
}
