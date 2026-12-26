import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useToast } from "@/components/ui/toast-provider";
import { clearActivePickBatch, readActivePickBatch } from "@/features/business/lib/active-pick-batch";
import { useActiveOrgId } from "@/hooks/use-org";
import { PICK_WALK_ORDERS_SEPARATOR } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";

export function ResumePickBatch() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const [orderGuids, setOrderGuids] = useState<string[]>([]);
  useFocusEffect(useCallback(() => setOrderGuids(readActivePickBatch(orgId)), [orgId]));

  if (orderGuids.length === 0) return null;

  const stop = () => {
    clearActivePickBatch(orgId);
    setOrderGuids([]);
    showToast({ message: t("business.picks.batch.stopped") });
  };

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}>
      <Button
        style={{ flex: 1 }}
        icon="play"
        label={t("business.picks.batch.resume", { count: orderGuids.length })}
        onPress={() =>
          router.push({ pathname: "/business/pick", params: { orders: orderGuids.join(PICK_WALK_ORDERS_SEPARATOR) } })
        }
      />
      <IconButton icon="close" accessibilityLabel={t("business.picks.batch.stop")} onPress={stop} />
    </View>
  );
}
