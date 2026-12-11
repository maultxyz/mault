import { router } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { usePriceUpdatesQuery } from "@/features/business/api/use-price-updates-query";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_PRICING_PATH, PRICE_UPDATES_TOAST_DURATION_MS, PRICING_UPDATES_TAB } from "@/lib/constants/business";
import { NOTIFIED_PRICE_UPDATE_COUNT_KEY_PREFIX } from "@/lib/constants/storage-keys";
import { readKv, writeKv } from "@/lib/storage/kv";

export function PriceUpdateToasts() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const { isAvailable, data } = usePriceUpdatesQuery();
  const cardCount = isAvailable ? data?.totalUpdateCount : undefined;

  useEffect(() => {
    if (!orgId || cardCount === undefined) return;
    const storageKey = `${NOTIFIED_PRICE_UPDATE_COUNT_KEY_PREFIX}${orgId}`;
    const notifiedCount = Number(readKv(storageKey) ?? 0);
    writeKv(storageKey, String(cardCount));
    if (cardCount <= notifiedCount) return;
    showToast({
      message: t("business.priceUpdatesAlert.trayMessage", { count: cardCount }),
      durationMs: PRICE_UPDATES_TOAST_DURATION_MS,
      action: {
        label: t("business.priceUpdatesAlert.trayReview"),
        onPress: () => router.push({ pathname: BUSINESS_PRICING_PATH, params: { tab: PRICING_UPDATES_TAB } }),
      },
    });
  }, [orgId, cardCount, showToast, t]);

  return null;
}
