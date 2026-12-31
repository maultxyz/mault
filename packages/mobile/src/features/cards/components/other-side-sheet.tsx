import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Sheet } from "@/components/ui/sheet";
import { OtherSidePicker } from "@/features/cards/components/other-side-picker";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import type { OtherSideSheetProps } from "@/lib/interfaces/cards";

export function OtherSideSheet({ visible, sides, selectedSide, onChange, onClose }: OtherSideSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet visible={visible} onClose={onClose} title={t("tokenBack.title")} description={t("tokenBack.description")}>
      <View style={{ paddingHorizontal: SCREEN_GUTTER, paddingBottom: SPACING.lg }}>
        <OtherSidePicker
          sides={sides}
          selectedSide={selectedSide}
          onChoose={(side) => onChange(side)}
          onChooseNone={() => onChange(null)}
        />
      </View>
    </Sheet>
  );
}
