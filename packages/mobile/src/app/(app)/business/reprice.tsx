import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { PageHeader } from "@/components/ui/page-header";
import { usePricedCollectionOptions } from "@/features/business/api/use-priced-collection-options";
import { OptionPickerField } from "@/features/business/components/option-picker-field";
import { RepricePreview } from "@/features/business/components/reprice-preview";
import { useTheme } from "@/hooks/use-theme";
import { REPRICE_ALL_COLLECTIONS_OPTION, REPRICE_ALL_INVENTORY_SCOPE } from "@/lib/constants/business";

export default function RepriceScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { isEnabled: canChooseCollection, options } = usePricedCollectionOptions();
  const [collectionGuid, setCollectionGuid] = useState(REPRICE_ALL_COLLECTIONS_OPTION);
  const isOneCollection = collectionGuid !== REPRICE_ALL_COLLECTIONS_OPTION;
  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.reprice.title")} subtitle={t("business.reprice.description")} />
      <RepricePreview
        key={collectionGuid}
        scope={isOneCollection ? { collectionGuid } : REPRICE_ALL_INVENTORY_SCOPE}
        header={
          canChooseCollection ? (
            <OptionPickerField
              label={t("business.reprice.collection")}
              placeholder={t("business.reprice.allCollections")}
              searchPlaceholder={t("business.pricingRules.editor.cards.collectionsSearch")}
              options={[
                { value: REPRICE_ALL_COLLECTIONS_OPTION, label: t("business.reprice.allCollections") },
                ...options,
              ]}
              selected={[collectionGuid]}
              onSelect={setCollectionGuid}
            />
          ) : undefined
        }
        onDone={() => router.back()}
      />
    </View>
  );
}
