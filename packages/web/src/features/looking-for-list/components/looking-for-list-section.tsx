import { CardImage } from "@/components/card-image";
import { EmptyState } from "@/components/empty-state";
import { SettingsSection } from "@/components/settings-section";
import { FieldError } from "@/components/ui/field";
import { LookingForCardSearch } from "@/features/looking-for-list/components/looking-for-card-search";
import { OrgProfileReorderButtons } from "@/features/org-profile/components/org-profile-reorder-buttons";
import { moveListItem } from "@/features/org-profile/lib/org-profile-form";
import type { LookingForListSectionProps } from "@/lib/interfaces/looking-for-list";
import {
  LOOKING_FOR_CARDS_MAX,
  lookingForCardKey,
  lookingForCardSubtitle,
} from "@magic-vault/shared";
import { IconCards } from "@tabler/icons-react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function LookingForListSection({ control, disabled, canEdit }: LookingForListSectionProps) {
  const { t } = useTranslation("org-profile");

  return (
    <Controller
      control={control}
      name="cards"
      render={({ field, fieldState }) => (
        <SettingsSection
          heading={t("lookingFor.heading")}
          description={t("lookingFor.description", {
            current: field.value.length,
            max: LOOKING_FOR_CARDS_MAX,
          })}
        >
          {canEdit && (
            <LookingForCardSearch
              selectedCards={field.value}
              disabled={disabled}
              onAdd={(card) => field.onChange([...field.value, card])}
            />
          )}
          <FieldError errors={[fieldState.error]} />
          {field.value.length === 0 ? (
            <EmptyState size="compact" icon={IconCards} title={t("lookingFor.empty")} />
          ) : (
            <ol className="flex flex-col divide-y divide-border">
              {field.value.map((card, index) => (
                <li key={lookingForCardKey(card)} className="flex items-center gap-2.5 py-2">
                  <span className="w-5 shrink-0 text-right text-xs text-foreground/70 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="aspect-[2.5/3.5] w-10 shrink-0 overflow-hidden rounded-sm">
                    <CardImage src={card.imageUrl ?? undefined} alt="" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-control font-medium max-md:line-clamp-2 md:truncate">{card.name}</span>
                    <span className="truncate text-xs text-foreground/70">
                      {lookingForCardSubtitle(card)}
                    </span>
                  </div>
                  {canEdit && (
                    <OrgProfileReorderButtons
                      itemLabel={card.name}
                      index={index}
                      count={field.value.length}
                      disabled={disabled}
                      onMove={(fromIndex, toIndex) =>
                        field.onChange(moveListItem(field.value, fromIndex, toIndex))
                      }
                      onRemove={() =>
                        field.onChange(
                          field.value.filter(
                            (selected) => lookingForCardKey(selected) !== lookingForCardKey(card),
                          ),
                        )
                      }
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
        </SettingsSection>
      )}
    />
  );
}
