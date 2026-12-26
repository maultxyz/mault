import { orderLineLabel } from "@magic-vault/shared";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { SPACING } from "@/lib/constants/theme";
import type { PickImportLinesProps } from "@/lib/interfaces/business";

export function PickImportLines({ lines }: PickImportLinesProps) {
  return (
    <View style={{ gap: SPACING.xs }}>
      {lines.map((line, index) => (
        <AppText key={index} size="sm">
          {`${line.quantity} ${orderLineLabel(line)}`}
        </AppText>
      ))}
    </View>
  );
}
