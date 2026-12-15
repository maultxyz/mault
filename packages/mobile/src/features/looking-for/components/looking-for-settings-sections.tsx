import { useTranslation } from "react-i18next";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { LookingForCardsSection } from "@/features/looking-for/components/looking-for-cards-section";
import type { LookingForSettingsSectionsProps } from "@/lib/interfaces/looking-for";

export function LookingForSettingsSections({ draft }: LookingForSettingsSectionsProps) {
  const { t } = useTranslation();
  return (
    <>
      <AppText size="sm" tone="secondary">
        {t("lookingFor.description")}
      </AppText>
      {!draft.canEdit ? <Callout tone="info" title={t("lookingFor.managersOnly")} /> : null}
      <LookingForCardsSection
        control={draft.control}
        disabled={draft.isSaving || !draft.canEdit}
        onAddCards={draft.openCardPicker}
      />
    </>
  );
}
