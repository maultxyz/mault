import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { piScanCardsPerMinute, raspberryPiHubStatus } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { Pill } from "@/components/ui/pill";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { useMachineLabels } from "@/features/machines/api/use-machine-labels";
import { useSorterAttentionHelp } from "@/features/machines/api/use-sorter-attention-help";
import { useActiveOrgId } from "@/hooks/use-org";
import { useNow } from "@/hooks/use-now";
import { RASPBERRY_PI_HUB_STATUS_TONES, RASPBERRY_PI_RATE_REFRESH_MS } from "@/lib/constants/raspberry-pis";
import { SPACING } from "@/lib/constants/theme";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";

export function RaspberryPiRunSummary({ host, machine }: RaspberryPiHubEntry) {
  const { t, i18n } = useTranslation();
  const { statusLabel } = useMachineLabels();
  const attentionHelp = useSorterAttentionHelp();
  const { data: collections = [] } = useQuery(collectionsQueryOptions(useActiveOrgId()));
  const now = useNow(RASPBERRY_PI_RATE_REFRESH_MS);
  const statusKey = raspberryPiHubStatus(host, machine);
  const scanState = host.scanState;
  const isRunning = statusKey === "sorting" || statusKey === "paused" || statusKey === "attention" || statusKey === "stopping";
  const cardsPerMinute = scanState && isRunning ? piScanCardsPerMinute(scanState, now) : null;
  const collectionName =
    machine?.collectionName ??
    collections.find((collection) => collection.guid === scanState?.collectionGuid)?.name ??
    null;
  const details = isRunning
    ? [
        collectionName ? t("machines.collection", { name: collectionName }) : null,
        machine?.presetName ?? null,
        t("machines.sessionCount", { count: scanState?.cardsScanned ?? 0 }),
        cardsPerMinute === null
          ? null
          : t("machines.hub.cardsPerMinute", {
              rate: new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(cardsPerMinute),
            }),
      ].filter((detail): detail is string => !!detail)
    : [];
  const hint =
    statusKey === "offline" ? t("machines.hub.offlineHint") : statusKey === "idle" ? t("machines.hub.idleHint") : null;

  return (
    <View style={{ gap: SPACING.xs }}>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: SPACING.sm }}>
        <View accessibilityLiveRegion="polite">
          <Pill label={t(`machines.hub.status.${statusKey}`)} tone={RASPBERRY_PI_HUB_STATUS_TONES[statusKey]} />
        </View>
        {hint ? (
          <AppText size="xs" tone="secondary">
            {hint}
          </AppText>
        ) : null}
      </View>
      {details.length > 0 ? (
        <AppText size="sm" tone="secondary" numberOfLines={2}>
          {details.join(" · ")}
        </AppText>
      ) : null}
      {isRunning && scanState?.lastCard?.name ? (
        <AppText size="sm" tone="secondary" numberOfLines={1}>
          {t("machines.recent.lastCard", { name: scanState.lastCard.name })}
        </AppText>
      ) : null}
      {machine?.attention ? (
        <Callout tone="destructive" title={statusLabel(machine)} description={attentionHelp(machine.attention)} />
      ) : null}
    </View>
  );
}
