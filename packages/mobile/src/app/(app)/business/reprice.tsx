import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { PageHeader } from "@/components/ui/page-header";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import { useTheme } from "@/hooks/use-theme";
import { REPRICE_ALL_INVENTORY_SCOPE } from "@/lib/constants/business";

export default function RepriceScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.reprice.title")} subtitle={t("business.reprice.description")} />
      <RepricePreview scope={REPRICE_ALL_INVENTORY_SCOPE} onDone={() => router.back()} />
    </View>
  );
}
