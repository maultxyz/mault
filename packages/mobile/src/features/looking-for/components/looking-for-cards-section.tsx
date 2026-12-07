import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { LOOKING_FOR_CARDS_MAX, lookingForCardKey, lookingForCardSubtitle } from "@magic-vault/shared";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ReorderButtons } from "@/features/org-profile/components/reorder-buttons";
import { moveListItem } from "@/features/org-profile/lib/move-list-item";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { translateFormErrorMessage } from "@/lib/form-validation";
import { LOOKING_FOR_THUMBNAIL_WIDTH } from "@/lib/constants/looking-for";
import type { LookingForCardsSectionProps } from "@/lib/interfaces/looking-for";

export function LookingForCardsSection({ control, disabled, onAddCards }: LookingForCardsSectionProps) {
  const { t } = useTranslation();
  return (
    <Controller
      control={control}
      name="cards"
      render={({ field, fieldState }) => {
        const isFull = field.value.length >= LOOKING_FOR_CARDS_MAX;
        return (
          <SettingsSection
            title={t("lookingFor.cards.heading")}
            description={t("lookingFor.cards.description", { max: LOOKING_FOR_CARDS_MAX })}
            badge={t("lookingFor.cards.count", { selected: field.value.length, max: LOOKING_FOR_CARDS_MAX })}
          >
            {field.value.length === 0 ? (
              <AppText size="xs" tone="secondary">
                {t("lookingFor.cards.empty")}
              </AppText>
            ) : (
              <ListGroup>
                {field.value.map((card, index) => (
                  <ListRow
                    key={lookingForCardKey(card)}
                    title={card.name}
                    subtitle={lookingForCardSubtitle(card)}
                    subtitleNumberOfLines={1}
                    leading={<CardThumbnail imageUrl={card.imageUrl} width={LOOKING_FOR_THUMBNAIL_WIDTH} />}
                    rightIsInteractive={!disabled}
                    right={
                      disabled ? undefined : (
                        <ReorderButtons
                          itemLabel={card.name}
                          isFirst={index === 0}
                          isLast={index === field.value.length - 1}
                          disabled={disabled}
                          onMoveUp={() => field.onChange(moveListItem(field.value, index, index - 1))}
                          onMoveDown={() => field.onChange(moveListItem(field.value, index, index + 1))}
                          onRemove={() =>
                            field.onChange(
                              field.value.filter(
                                (candidate) => lookingForCardKey(candidate) !== lookingForCardKey(card),
                              ),
                            )
                          }
                        />
                      )
                    }
                  />
                ))}
              </ListGroup>
            )}
            {fieldState.error?.message ? (
              <AppText size="xs" tone="destructive" accessibilityRole="alert">
                {translateFormErrorMessage(t, fieldState.error.message)}
              </AppText>
            ) : null}
            {!disabled ? (
              <ListGroup>
                <ListRow
                  icon="plus"
                  title={isFull ? t("lookingFor.cards.manage") : t("lookingFor.cards.add")}
                  onPress={onAddCards}
                />
              </ListGroup>
            ) : null}
          </SettingsSection>
        );
      }}
    />
  );
}
