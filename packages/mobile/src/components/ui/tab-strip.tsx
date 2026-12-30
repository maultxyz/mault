import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View, type LayoutRectangle, type ScrollViewInstance } from "react-native";
import Animated, { useAnimatedStyle, withSpring } from "react-native-reanimated";
import { AppText } from "@/components/ui/app-text";
import { useTheme } from "@/hooks/use-theme";
import { SELECTION_SPRING } from "@/lib/constants/motion";
import { CONTROL_RADIUS, RADIUS, SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { CHIP_MIN_HEIGHT, CHIP_TOUCH_TARGET_PADDING, COUNT_BADGE_LINE_HEIGHT, COUNT_BADGE_MIN_SIZE } from "@/lib/constants/ui";
import type { TabStripProps } from "@/lib/interfaces/ui";

export function TabStrip<T extends string>({ items, value, onChange, inline = false, itemGap = SPACING.xs, accessibilityLabel }: TabStripProps<T>) {
  const colors = useTheme();
  const [tabLayouts, setTabLayouts] = useState<Partial<Record<string, LayoutRectangle>>>({});
  const scrollRef = useRef<ScrollViewInstance>(null);
  const hasScrolledRef = useRef(false);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const activeLayout = tabLayouts[value];
  const centeredOffset =
    activeLayout && visibleWidth > 0 ? Math.max(0, activeLayout.x - (visibleWidth - activeLayout.width) / 2) : null;

  useEffect(() => {
    if (centeredOffset === null) return;
    scrollRef.current?.scrollTo({ x: centeredOffset, animated: hasScrolledRef.current });
    hasScrolledRef.current = true;
  }, [centeredOffset]);

  const selectionStyle = useAnimatedStyle(() => {
    if (!activeLayout) return { opacity: 0 };
    return {
      opacity: 1,
      width: withSpring(activeLayout.width, SELECTION_SPRING),
      height: activeLayout.height,
      transform: [
        { translateX: withSpring(activeLayout.x, SELECTION_SPRING) },
        { translateY: withSpring(activeLayout.y, SELECTION_SPRING) },
      ],
    };
  });
  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 0, flexShrink: 1, marginVertical: -CHIP_TOUCH_TARGET_PADDING }}
      onLayout={(event) => setVisibleWidth(event.nativeEvent.layout.width)}
    >
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: "row",
        gap: itemGap,
        paddingVertical: CHIP_TOUCH_TARGET_PADDING,
        paddingHorizontal: inline ? 0 : SCREEN_GUTTER,
      }}
    >
      {activeLayout ? (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", top: 0, left: 0, borderRadius: CONTROL_RADIUS, backgroundColor: colors.primarySelected },
            selectionStyle,
          ]}
        />
      ) : null}
      {items.map((item) => {
        const active = item.value === value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            hitSlop={{ top: CHIP_TOUCH_TARGET_PADDING, bottom: CHIP_TOUCH_TARGET_PADDING }}
            onLayout={(event) => {
              const { layout } = event.nativeEvent;
              setTabLayouts((current) => ({ ...current, [item.value]: layout }));
            }}
            onPress={() => onChange(item.value)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              minHeight: CHIP_MIN_HEIGHT,
              paddingHorizontal: SPACING.md + 2,
              borderRadius: CONTROL_RADIUS,
              backgroundColor:
                active && !activeLayout ? colors.primarySelected : pressed && !active ? colors.tonal : "transparent",
            })}
          >
            <AppText size="sm" weight="semibold" tone={active ? "primary" : "secondary"}>
              {item.label}
            </AppText>
            {item.badge ? (
              <View
                style={{
                  minWidth: COUNT_BADGE_MIN_SIZE,
                  minHeight: COUNT_BADGE_MIN_SIZE,
                  paddingHorizontal: 4,
                  paddingVertical: 1,
                  borderRadius: RADIUS.full,
                  backgroundColor: colors.destructiveStrong,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AppText size="2xs" weight="semibold" style={{ color: colors.onStatusStrong, lineHeight: COUNT_BADGE_LINE_HEIGHT }}>
                  {item.badge > 99 ? "99+" : String(item.badge)}
                </AppText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
    </ScrollView>
  );
}
