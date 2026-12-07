import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { useLookingForListDraft } from "@/features/looking-for/api/use-looking-for-list-draft";
import { LookingForCardsSection } from "@/features/looking-for/components/looking-for-cards-section";
import { SettingsPage } from "@/features/settings/components/settings-page";

export default function LookingForSettingsScreen() {
  const { t } = useTranslation();
  const draft = useLookingForListDraft();

  return (
    <SettingsPage
      title={t("settings.sections.lookingFor.title")}
      isLoading={draft.isLoading}
      isLoadError={draft.isLoadError}
      isRetryingLoad={draft.isRetryingLoad}
      onRetryLoad={draft.retryLoad}
      onRefresh={draft.refresh}
      isDirty={draft.isDirty}
      isSaveBarVisible={draft.canEdit && draft.isDirty}
      isSaving={draft.isSaving}
      saveError={draft.saveError}
      onSave={draft.save}
      onDiscard={draft.discard}
    >
      <AppText size="sm" tone="secondary">
        {t("lookingFor.description")}
      </AppText>
      {!draft.canEdit ? <Callout tone="info" title={t("lookingFor.managersOnly")} /> : null}
      <LookingForCardsSection
        control={draft.control}
        disabled={draft.isSaving || !draft.canEdit}
        onAddCards={draft.openCardPicker}
      />
    </SettingsPage>
  );
}
