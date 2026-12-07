import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { Icon } from "@/components/ui/icon";
import { useTheme } from "@/hooks/use-theme";
import { CARD_THUMBNAIL_RADIUS } from "@/lib/constants/theme";
import { CHECK_MARK_ENTER_MS, CHECKBOX_INDICATOR_SIZE, DISABLED_OPACITY } from "@/lib/constants/ui";
import type { CheckboxIndicatorProps } from "@/lib/interfaces/ui";

export function CheckboxIndicator({ checked, disabled = false }: CheckboxIndicatorProps) {
  const colors = useTheme();
  const hasMountedRef = useRef(false);
  useEffect(() => {
    hasMountedRef.current = true;
  }, []);
  return (
    <View
      style={{
        width: CHECKBOX_INDICATOR_SIZE,
        height: CHECKBOX_INDICATOR_SIZE,
        borderRadius: CARD_THUMBNAIL_RADIUS,
        borderWidth: 1.5,
        borderColor: checked ? colors.primary : colors.foregroundSecondary,
        backgroundColor: checked ? colors.primary : colors.card,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? DISABLED_OPACITY : 1,
      }}
    >
      {checked ? (
        <Animated.View entering={hasMountedRef.current ? ZoomIn.duration(CHECK_MARK_ENTER_MS) : undefined}>
          <Icon name="check" size={16} color={colors.primaryForeground} />
        </Animated.View>
      ) : null}
    </View>
  );
}
