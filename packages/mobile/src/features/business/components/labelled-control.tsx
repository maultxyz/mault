import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SPACING } from "@/lib/constants/theme";
import type { LabelledControlProps } from "@/lib/interfaces/business";

export function LabelledControl({ label, children }: LabelledControlProps) {
  return (
    <View style={{ gap: SPACING.xs + 2 }}>
      <AppText size="xs" weight="medium">
        {label}
      </AppText>
      {children}
    </View>
  );
}
