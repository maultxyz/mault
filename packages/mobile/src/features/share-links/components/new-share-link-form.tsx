import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  DEFAULT_SHARE_LINK_LENGTHS,
  DEFAULT_SHARE_LINK_PURPOSE,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT,
  DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT,
  DEFAULT_SHARE_LINK_SHOWS_PRICES,
  DEFAULT_SHARE_LINK_SHOWS_SCANS,
  DEFAULT_SHARE_LINK_SHOWS_STATS,
  chosenShareLinkHours,
  defaultMonitorLinkExpiryDays,
  HOURS_PER_DAY,
  SHARE_LINK_LABEL_MAX_LENGTH,
  longestMonitorLinkExpiryDays,
  longestShareLinkHours,
  shareLinkDurationOfHours,
  shareLinkHourOptions,
  ShareLinkCreationRateLimitedError,
  ShareLinkLimitReachedError,
  type ShareLinkPurpose,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SwitchRow } from "@/components/ui/switch-row";
import { TextField } from "@/components/ui/text-field";
import { usePublicShareLinksEnabled } from "@/features/share-links/api/use-public-share-links-enabled";
import { useShareLinkLabelsEnabled } from "@/features/share-links/api/use-share-link-labels-enabled";
import { useShareLinkScanVisibilityEnabled } from "@/features/share-links/api/use-share-link-scan-visibility-enabled";
import { useShareLinkStatsVisibilityEnabled } from "@/features/share-links/api/use-share-link-stats-visibility-enabled";
import { createMonitorLink } from "@/features/collections/api/collection-cards";
import { billingQueryOptions } from "@/features/org/api/billing";
import { invalidateShareLinks, shareLinksQueryOptions } from "@/features/share-links/api/share-links";
import { createStorageShareLink } from "@/features/storage/api/storage-share-links";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import type { NewShareLinkFormProps } from "@/lib/interfaces/share-links";

export function NewShareLinkForm({ kind, subjectGuid, initialPurpose, onCreated, onBack }: NewShareLinkFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const [chosenExpiryDays, setChosenExpiryDays] = useState<number | null>(null);
  const [chosenExpiryHours, setChosenExpiryHours] = useState<number | null>(null);
  const [showsPrices, setShowsPrices] = useState(DEFAULT_SHARE_LINK_SHOWS_PRICES);
  const [showsScans, setShowsScans] = useState(DEFAULT_SHARE_LINK_SHOWS_SCANS);
  const canChooseScanVisibility = useShareLinkScanVisibilityEnabled();
  const [showsStats, setShowsStats] = useState(DEFAULT_SHARE_LINK_SHOWS_STATS);
  const canChooseStatsVisibility = useShareLinkStatsVisibilityEnabled() && kind === "collection";
  const canCreatePublicLinks = usePublicShareLinksEnabled();
  const [isPublic, setIsPublic] = useState(false);
  const showsLabelField = useShareLinkLabelsEnabled();
  const [label, setLabel] = useState("");
  const [requiresGuestContact, setRequiresGuestContact] = useState(DEFAULT_SHARE_LINK_REQUIRES_GUEST_CONTACT);
  const [requiresGuestAccount, setRequiresGuestAccount] = useState(DEFAULT_SHARE_LINK_REQUIRES_GUEST_ACCOUNT);
  const [purpose, setPurpose] = useState<ShareLinkPurpose>(initialPurpose ?? DEFAULT_SHARE_LINK_PURPOSE);
  const { data: billing } = useQuery(billingQueryOptions(orgId));
  const lengths = billing?.shareLinkLengths ?? DEFAULT_SHARE_LINK_LENGTHS;
  const expiresInDays = chosenExpiryDays ?? defaultMonitorLinkExpiryDays(lengths.monitorLinkExpiryDays);
  const isFixedLengthLink = purpose === "trade" || billing?.longShareLinks === false;
  const hourOptions = shareLinkHourOptions(lengths, purpose);
  const hasHourChoices = hourOptions.length > 1;
  const expiresInHours = chosenShareLinkHours(hourOptions, chosenExpiryHours);
  const expiryLabel = (days: number) => t("shareLink.expiryOption", { count: days });
  const durationLabel = (hours: number) => {
    const duration = shareLinkDurationOfHours(hours);
    return duration.unit === "days"
      ? t("shareLink.durationDays", { count: duration.count })
      : t("shareLink.durationHours", { count: duration.count });
  };

  const create = useMutation({
    mutationFn: async () => {
      const options = {
        expiresInDays,
        expiresInHours,
        showPrices: showsPrices,
        purpose,
        requireGuestContact: requiresGuestContact,
        requireGuestAccount: requiresGuestAccount,
        showsScans,
        ...(canChooseStatsVisibility && !showsStats ? { showsStats } : {}),
        isPublic,
        label: showsLabelField ? label : "",
      };
      const created =
        kind === "storage"
          ? await createStorageShareLink(subjectGuid, options)
          : await createMonitorLink(subjectGuid, options);
      invalidateShareLinks(queryClient);
      const links = await queryClient.fetchQuery({ ...shareLinksQueryOptions(orgId, subjectGuid), staleTime: 0 });
      return links.some((link) => link.guid === created.guid) ? created.guid : null;
    },
    onSuccess: (createdLinkGuid) => onCreated(createdLinkGuid),
  });

  return (
    <PinnedActionsLayout
      actionsDirection="row"
      actions={
        <>
          <Button variant="secondary" icon="arrowLeft" label={t("common.back")} style={{ flex: 1 }} onPress={onBack} />
          <Button icon="plus" label={t("shareLink.create")} style={{ flex: 1 }} loading={create.isPending} onPress={() => create.mutate()} />
        </>
      }
    >
      {create.isError ? (
        <Callout
          tone="destructive"
          title={
            create.error instanceof ShareLinkLimitReachedError
              ? t("shareLink.limitReached", { max: create.error.maxShareLinks })
              : create.error instanceof ShareLinkCreationRateLimitedError
                ? t("shareLink.creationRateLimited", { max: create.error.maxShareLinksPerHour })
                : t("shareLink.createFailed")
          }
          error={create.error}
        />
      ) : null}
      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("shareLink.typeLabel")} />
        <SegmentedControl
          options={[
            { value: "view", label: t("shareLink.monitorType") },
            { value: "trade", label: t("shareLink.tradeType") },
          ]}
          value={purpose}
          onChange={(value) => setPurpose(value as ShareLinkPurpose)}
        />
        <AppText size="xs" tone="secondary">
          {purpose === "trade" ? t("shareLink.tradeTypeDescription") : t("shareLink.monitorTypeDescription")}
        </AppText>
      </View>
      {showsLabelField ? (
        <View style={{ gap: SPACING.xs }}>
          <TextField
            label={t("shareLink.labelLabel")}
            value={label}
            onChangeText={setLabel}
            placeholder={t("shareLink.labelPlaceholder")}
            maxLength={SHARE_LINK_LABEL_MAX_LENGTH}
            autoCapitalize="sentences"
            returnKeyType="done"
          />
          <AppText size="xs" tone="secondary">
            {t("shareLink.labelDescription")}
          </AppText>
        </View>
      ) : null}
      {isFixedLengthLink && (purpose !== "trade" || !hasHourChoices) ? (
        <Callout
          tone="info"
          title={
            purpose === "trade"
              ? t("shareLink.tradeLengthNote", { duration: durationLabel(hourOptions[0]) })
              : t(hasHourChoices ? "shareLink.monitorShortLengthChoicesNote" : "shareLink.monitorShortLengthNote", {
                  duration: durationLabel(longestShareLinkHours(hourOptions)),
                  longestDuration: durationLabel(
                    longestMonitorLinkExpiryDays(lengths.monitorLinkExpiryDays) * HOURS_PER_DAY,
                  ),
                })
          }
        />
      ) : null}
      {isFixedLengthLink && hasHourChoices ? (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("shareLink.expiryLabel")} />
          <SegmentedControl
            options={hourOptions.map((hours) => ({
              value: String(hours),
              label: durationLabel(hours),
            }))}
            value={String(expiresInHours)}
            onChange={(value) => setChosenExpiryHours(Number(value))}
          />
        </View>
      ) : null}
      {isFixedLengthLink ? null : (
        <View style={{ gap: SPACING.sm }}>
          <SectionHeader title={t("shareLink.expiryLabel")} />
          <SegmentedControl
            options={lengths.monitorLinkExpiryDays.map((days) => ({
              value: String(days),
              label: expiryLabel(days),
            }))}
            value={String(expiresInDays)}
            onChange={(value) => setChosenExpiryDays(Number(value))}
          />
        </View>
      )}
      <SwitchRow
        title={t("shareLink.showPrices")}
        description={t("shareLink.showPricesDescription")}
        value={showsPrices}
        onValueChange={setShowsPrices}
      />
      {canChooseStatsVisibility ? (
        <SwitchRow
          title={t("shareLink.showStats")}
          description={t("shareLink.showStatsDescription")}
          value={showsStats}
          onValueChange={setShowsStats}
        />
      ) : null}
      {canChooseScanVisibility ? (
        <SwitchRow
          title={t("shareLink.showScans")}
          description={t("shareLink.showScansDescription")}
          value={showsScans}
          onValueChange={setShowsScans}
        />
      ) : null}
      {canCreatePublicLinks ? (
        <SwitchRow
          title={t("shareLink.publicLink")}
          description={t("shareLink.publicLinkDescription")}
          value={isPublic}
          onValueChange={setIsPublic}
        />
      ) : null}
      {purpose === "trade" ? (
        <SwitchRow
          title={t("shareLink.requireGuestContact")}
          description={t("shareLink.requireGuestContactDescription")}
          value={requiresGuestContact}
          onValueChange={setRequiresGuestContact}
        />
      ) : null}
      {purpose === "trade" ? (
        <SwitchRow
          title={t("shareLink.requireGuestAccount")}
          description={t("shareLink.requireGuestAccountDescription")}
          value={requiresGuestAccount}
          onValueChange={setRequiresGuestAccount}
        />
      ) : null}
    </PinnedActionsLayout>
  );
}
