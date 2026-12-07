import { useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Icon } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/section-header";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";
import { TRANSIENT_ENTER_MS } from "@/lib/constants/ui";
import type { CollapsibleSectionProps } from "@/lib/interfaces/ui";

export function CollapsibleSection({ title, children, initiallyOpen = false }: CollapsibleSectionProps) {
  const colors = useTheme();
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  return (
    <View style={{ gap: SPACING.sm }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: isOpen }}
        onPress={() => setIsOpen((open) => !open)}
      >
        <SectionHeader
          title={title}
          action={<Icon name={isOpen ? "collapse" : "expand"} size={16} color={colors.foregroundSecondary} />}
        />
      </Pressable>
      {isOpen ? (
        <Animated.View entering={FadeIn.duration(TRANSIENT_ENTER_MS)} style={{ gap: SPACING.sm }}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}
