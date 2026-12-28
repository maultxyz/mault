import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { LookingForAddResults } from "@/features/looking-for/components/looking-for-add-results";
import { LookingForCatalogSearch } from "@/features/looking-for/components/looking-for-catalog-search";

export default function LookingForAddScreen() {
  const { t } = useTranslation();
  return (
    <Screen
      header={
        <PageHeader
          title={t("lookingFor.picker.title")}
          subtitle={t("lookingFor.manage.addDescription")}
          onBack={() => router.back()}
        />
      }
      footer={<Button size="lg" label={t("common.done")} onPress={() => router.back()} />}
    >
      <LookingForCatalogSearch renderCards={(cards) => <LookingForAddResults cards={cards} />} />
    </Screen>
  );
}
