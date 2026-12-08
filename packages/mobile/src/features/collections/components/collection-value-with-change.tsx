import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { ValueChangeLine } from "@/features/collections/components/value-change-line";
import { SPACING } from "@/lib/constants/theme";
import type { CollectionValueWithChangeProps } from "@/lib/interfaces/library";

export function CollectionValueWithChange({ value, change }: CollectionValueWithChangeProps) {
  if (!value) return null;
  return (
    <View style={{ alignItems: "flex-end", gap: SPACING.xs / 2, flexShrink: 0 }}>
      <AppText weight="semibold" numberOfLines={1}>
        {value}
      </AppText>
      {change && change.direction !== "flat" ? <ValueChangeLine change={change} /> : null}
    </View>
  );
}
