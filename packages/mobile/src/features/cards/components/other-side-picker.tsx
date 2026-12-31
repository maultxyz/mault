import { tokenBackLabelParts } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardArt } from "@/components/cards/card-art";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { PressableScale } from "@/components/ui/pressable-scale";
import { useTheme } from "@/hooks/use-theme";
import { CARD_ASPECT_RATIO } from "@/lib/constants/collections";
import { OTHER_SIDE_TILE_WIDTH } from "@/lib/constants/cards";
import { BADGE_RADIUS, FIELD_RADIUS, SPACING } from "@/lib/constants/theme";
import type { OtherSidePickerProps } from "@/lib/interfaces/cards";

export function OtherSidePicker({ sides, selectedSide, disabled = false, onChoose, onChooseNone }: OtherSidePickerProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  return (
    <View style={{ gap: SPACING.sm }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {sides.map((side) => {
          const parts = tokenBackLabelParts(side.name);
          const isSelected = side.name === selectedSide;
          const caption = [parts.number ? t("tokenBack.number", { number: parts.number }) : null, parts.detail]
            .filter(Boolean)
            .join(" · ");
          return (
            <PressableScale
              key={side.name}
              disabled={disabled}
              onPress={() => onChoose(side.name)}
              accessibilityRole="button"
              accessibilityLabel={[parts.name, caption].filter(Boolean).join(", ")}
              accessibilityState={{ selected: isSelected, disabled }}
              style={{
                width: OTHER_SIDE_TILE_WIDTH,
                gap: SPACING.xs,
                padding: SPACING.xs,
                borderRadius: FIELD_RADIUS,
                borderWidth: 2,
                borderColor: isSelected ? colors.primary : "transparent",
                backgroundColor: colors.tonal,
                opacity: disabled ? 0.5 : 1,
              }}
            >
              <View style={{ aspectRatio: CARD_ASPECT_RATIO, borderRadius: FIELD_RADIUS, overflow: "hidden" }}>
                {side.image ? (
                  <CardArt
                    imageUrl={side.image.normal}
                    placeholderUrl={side.image.small}
                    accessible={false}
                    style={{ width: "100%", height: "100%" }}
                  />
                ) : (
                  <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.tonal }}>
                    <Icon name="multiCard" color={colors.foregroundSecondary} />
                  </View>
                )}
                {isSelected ? (
                  <View
                    style={{
                      position: "absolute",
                      top: SPACING.xs,
                      right: SPACING.xs,
                      width: 24,
                      height: 24,
                      borderRadius: BADGE_RADIUS,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: colors.primary,
                    }}
                  >
                    <Icon name="check" size={16} color={colors.primaryForeground} />
                  </View>
                ) : null}
              </View>
              <AppText weight="medium" numberOfLines={1}>
                {parts.name}
              </AppText>
              {caption ? (
                <AppText size="xs" tone="secondary" numberOfLines={1}>
                  {caption}
                </AppText>
              ) : null}
            </PressableScale>
          );
        })}
      </View>
      {onChooseNone ? (
        <Button variant="secondary" label={t("tokenBack.none")} disabled={disabled} onPress={onChooseNone} />
      ) : null}
    </View>
  );
}
