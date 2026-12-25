import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import type { OrgShareLink } from "@magic-vault/shared";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { billingQueryOptions } from "@/features/org/api/billing";
import { tradeShareLinksQueryOptions } from "@/features/share-links/api/share-links";
import { useRevokeShareLink } from "@/features/share-links/api/use-revoke-share-link";
import { EditShareLinkForm } from "@/features/share-links/components/edit-share-link-form";
import { ExistingShareLink } from "@/features/share-links/components/existing-share-link";
import { ShareLinkList } from "@/features/share-links/components/share-link-list";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";

export default function TradeLinksScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = billing.data?.featureFlags?.tradeLinksList === true;
  const links = useQuery(tradeShareLinksQueryOptions(orgId, isEnabled));
  const revoke = useRevokeShareLink();
  const [shownLink, setShownLink] = useState<OrgShareLink | null>(null);

  const [editedLink, setEditedLink] = useState<OrgShareLink | null>(null);

  const showList = () => {
    setShownLink(null);
    AccessibilityInfo.announceForAccessibility(t("tradeOffers.tradeLinks.title"));
  };

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={editedLink ? t("shareLinks.editTitle") : shownLink ? t("shareLinks.linkTitle") : t("tradeOffers.tradeLinks.title")}
        subtitle={editedLink ? t("shareLinks.editDescription") : shownLink ? shownLink.subjectName : t("tradeOffers.tradeLinks.description")}
      />
      {editedLink ? (
        <EditShareLinkForm
          link={editedLink}
          onClose={() => {
            setEditedLink(null);
            AccessibilityInfo.announceForAccessibility(t("shareLinks.viewAnnouncements.link"));
          }}
        />
      ) : shownLink ? (
        <ExistingShareLink linkGuid={shownLink.guid} subjectGuid={shownLink.subjectGuid} onClose={showList} onEdit={(link) => {
          setEditedLink(link);
          AccessibilityInfo.announceForAccessibility(t("shareLinks.editTitle"));
        }} />
      ) : (
        <PinnedActionsLayout>
          {links.isError ? (
            <Callout
              tone="destructive"
              title={t("tradeOffers.tradeLinks.loadFailed")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("recovery.retry")}
                  loading={links.isRefetching}
                  onPress={() => void links.refetch()}
                />
              }
            />
          ) : null}
          {revoke.isError ? <Callout tone="destructive" title={t("shareLinks.revokeFailed")} /> : null}
          {links.isLoading || billing.isLoading ? (
            <ListSkeleton rows={3} hasSubtitle hasTrailing={false} />
          ) : links.data?.length ? (
            <ShareLinkList
              links={links.data}
              showsSubject
              onSelect={(link) => {
                setShownLink(link);
                AccessibilityInfo.announceForAccessibility(t("shareLinks.viewAnnouncements.link"));
              }}
              onRevoke={(link) => revoke.mutate(link.guid)}
            />
          ) : links.data ? (
            <EmptyState
              icon="link"
              title={t("tradeOffers.tradeLinks.emptyTitle")}
              description={t("tradeOffers.tradeLinks.emptyDescription")}
            />
          ) : null}
        </PinnedActionsLayout>
      )}
    </View>
  );
}
