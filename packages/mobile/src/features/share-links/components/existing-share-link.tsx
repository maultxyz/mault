import { useQuery } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QuickActions } from "@/components/ui/quick-actions";
import { Surface } from "@/components/ui/surface";
import { orgShareLinkDisplayUrl, orgShareLinkUrl, shareLinksQueryOptions } from "@/features/share-links/api/share-links";
import { useConfirmRevokeShareLink } from "@/features/share-links/api/use-confirm-revoke-share-link";
import { useShareLinkEditingEnabled } from "@/features/share-links/api/use-share-link-editing-enabled";
import { useRevokeShareLink } from "@/features/share-links/api/use-revoke-share-link";
import { ShareLinkDetailPills } from "@/features/share-links/components/share-link-detail-pills";
import { ShareLinkQr } from "@/features/share-links/components/share-link-qr";
import { ShareLinkQrSkeleton } from "@/features/share-links/components/share-link-qr-skeleton";
import { shareLinkTitle } from "@/features/share-links/lib/share-link-title";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { formatDateTime } from "@/lib/dates";
import { playSuccessHaptic } from "@/lib/haptics";
import type { QuickAction } from "@/lib/interfaces/ui";
import type { ExistingShareLinkProps } from "@/lib/interfaces/share-links";
import { shareLink } from "@/lib/share-link";

export function ExistingShareLink({ linkGuid, subjectGuid, onClose, onEdit }: ExistingShareLinkProps) {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const links = useQuery(shareLinksQueryOptions(orgId, subjectGuid));
  const link = links.data?.find((candidate) => candidate.guid === linkGuid);
  const revoke = useRevokeShareLink(onClose);
  const canEdit = useShareLinkEditingEnabled();
  const confirmRevoke = useConfirmRevokeShareLink();
  const [hasCopied, setHasCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const url = link ? orgShareLinkUrl(link) : null;
  const displayUrl = link ? orgShareLinkDisplayUrl(link) : null;

  const copyUrl = async (value: string) => {
    try {
      await Clipboard.setStringAsync(value);
      setHasCopied(true);
      setCopyFailed(false);
      playSuccessHaptic();
      AccessibilityInfo.announceForAccessibility(t("shareLinks.cardLinkCopied"));
    } catch {
      setCopyFailed(true);
    }
  };

  const actions: QuickAction[] =
    link && url
      ? [
          {
            key: "copy",
            icon: hasCopied ? "check" : "copy",
            label: hasCopied ? t("shareLinks.copied") : t("shareLinks.copy"),
            onPress: () => void copyUrl(url),
          },
          ...(displayUrl
            ? [
                {
                  key: "display",
                  icon: "desktop" as const,
                  label: t("shareLinks.tvDisplay"),
                  onPress: () => void shareLink(displayUrl),
                },
              ]
            : []),
          ...(canEdit
            ? [
                {
                  key: "edit",
                  icon: "edit" as const,
                  label: t("shareLinks.edit"),
                  onPress: () => onEdit(link),
                },
              ]
            : []),
          {
            key: "revoke",
            icon: "trash",
            label: t("shareLinks.revoke"),
            isDestructive: true,
            onPress: () => confirmRevoke(() => revoke.mutate(link.guid)),
          },
        ]
      : [];

  return (
    <PinnedActionsLayout
      actionsDirection="row"
      actions={
        <>
          <Button variant="secondary" icon="arrowLeft" label={t("common.back")} style={{ flex: 1 }} onPress={onClose} />
          {url ? <Button icon="share" label={t("shareLink.share")} style={{ flex: 1 }} onPress={() => void shareLink(url)} /> : null}
        </>
      }
    >
      {links.isLoading ? <ShareLinkQrSkeleton /> : null}
      {revoke.isError ? <Callout tone="destructive" title={t("shareLinks.revokeFailed")} /> : null}
      {copyFailed ? <Callout tone="destructive" title={t("shareLinks.cardLinkCopyFailed")} /> : null}
      {!links.isLoading && !link ? <Callout tone="info" title={t("shareLinks.notFound")} /> : null}
      {link && url ? (
        <>
          <Surface style={{ alignItems: "center", gap: SPACING.lg }}>
            <View style={{ alignItems: "center", gap: SPACING.xs }}>
              <AppText size="lg" weight="semibold" heading accessibilityRole="header" style={{ textAlign: "center" }}>
                {shareLinkTitle(t, link)}
              </AppText>
              <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
                {[
                  t("shareLink.expiresAt", { date: formatDateTime(link.expiresAt, i18n.language) }),
                  link.clickCount !== undefined && t("shareLinks.clicks", { count: link.clickCount }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </AppText>
            </View>
            <ShareLinkQr url={url} />
            <AppText selectable size="sm" numberOfLines={1} ellipsizeMode="middle" style={{ textAlign: "center" }}>
              {url}
            </AppText>
            <ShareLinkDetailPills link={link} />
          </Surface>
          <QuickActions actions={actions} />
          {displayUrl ? (
            <AppText size="xs" tone="secondary" style={{ textAlign: "center" }}>
              {t("shareLink.displayDescription")}
            </AppText>
          ) : null}
        </>
      ) : null}
    </PinnedActionsLayout>
  );
}
