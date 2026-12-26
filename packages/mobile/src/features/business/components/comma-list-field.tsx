import { useEffect, useState } from "react";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { TextField } from "@/components/ui/text-field";
import { toCommaList } from "@/features/business/lib/comma-list";
import { SPACING } from "@/lib/constants/theme";
import type { CommaListFieldProps } from "@/lib/interfaces/business";

export function CommaListField({ label, value, onChange, placeholder, hint }: CommaListFieldProps) {
  const savedText = value.join(", ");
  const [text, setText] = useState(savedText);
  useEffect(() => {
    setText((current) => (toCommaList(current).join(", ") === savedText ? current : savedText));
  }, [savedText]);
  return (
    <View style={{ gap: SPACING.xs }}>
      <TextField
        label={label}
        value={text}
        placeholder={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="done"
        onChangeText={(next) => {
          setText(next);
          onChange(toCommaList(next));
        }}
      />
      <AppText size="xs" tone="secondary">
        {hint}
      </AppText>
    </View>
  );
}
