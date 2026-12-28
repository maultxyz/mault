import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Animated, Pressable, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Reanimated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/app-text";
import { Icon } from "@/components/ui/icon";
import { useLayoutMotion } from "@/hooks/use-layout-motion";
import { useTheme } from "@/hooks/use-theme";
import { SCREEN_GUTTER, SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import {
  MIN_TOUCH_TARGET,
  TOAST_BOTTOM_OFFSET,
  TOAST_DEFAULT_DURATION_MS,
  TOAST_DISMISS_ICON_SIZE,
  TOAST_FADE_MS,
  TOAST_SCREEN_READER_DURATION_MULTIPLIER,
  TOAST_SWIPE_ACTIVATION_OFFSET,
  TOAST_SWIPE_DISMISS_DISTANCE,
  TOAST_SWIPE_DISMISS_VELOCITY,
} from "@/lib/constants/ui";
import { RISE_ENTERING, RISE_EXITING, TOAST_CHECK_ENTERING } from "@/lib/constants/motion";
import { playErrorHaptic, playSuccessHaptic } from "@/lib/haptics";
import type { ToastContextValue, ToastOptions, ToastProviderProps } from "@/lib/interfaces/ui";

const ToastContext = createContext<ToastContextValue>({ showToast: () => {}, dismissToast: () => {} });

interface VisibleToast extends ToastOptions {
  toastId: number;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const whenMotionAllowed = useLayoutMotion();
  const { t } = useTranslation();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const [toast, setToast] = useState<VisibleToast | null>(null);
  const toastRef = useRef<VisibleToast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingMsRef = useRef(0);
  const startedAtRef = useRef(0);
  const nextToastIdRef = useRef(1);
  const swipeOffset = useRef(new Animated.Value(0)).current;
  const reduceMotionRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const finish = useCallback(
    (actionTaken: boolean) => {
      clearTimer();
      const current = toastRef.current;
      toastRef.current = null;
      setToast(null);
      if (current && !actionTaken) current.onExpire?.();
    },
    [],
  );

  const startTimer = useCallback(
    (durationMs: number) => {
      clearTimer();
      remainingMsRef.current = durationMs;
      startedAtRef.current = Date.now();
      timerRef.current = setTimeout(() => finish(false), durationMs);
    },
    [finish],
  );

  const showToast = useCallback(
    (options: ToastOptions) => {
      const isAnotherToastShown =
        toastRef.current != null &&
        (options.toastKey == null || toastRef.current.toastKey !== options.toastKey);
      if (isAnotherToastShown && options.skipsWhileAnotherToastIsShown) return;
      if (toastRef.current) finish(false);
      const next: VisibleToast = { ...options, toastId: nextToastIdRef.current++ };
      toastRef.current = next;
      setToast(next);
      if (options.tone === "success") playSuccessHaptic();
      else if (options.tone === "destructive" && !options.action) playErrorHaptic();
      AccessibilityInfo.announceForAccessibility(
        options.action ? `${options.message}. ${options.action.label}` : options.message,
      );
      void AccessibilityInfo.isScreenReaderEnabled().then((screenReaderOn) => {
        if (toastRef.current?.toastId !== next.toastId) return;
        const baseDurationMs = options.durationMs ?? TOAST_DEFAULT_DURATION_MS;
        startTimer(screenReaderOn ? baseDurationMs * TOAST_SCREEN_READER_DURATION_MULTIPLIER : baseDurationMs);
      });
    },
    [finish, startTimer],
  );

  const pauseTimer = () => {
    if (!timerRef.current) return;
    clearTimer();
    remainingMsRef.current = Math.max(0, remainingMsRef.current - (Date.now() - startedAtRef.current));
  };
  const resumeTimer = () => {
    if (toastRef.current && !timerRef.current) startTimer(Math.max(remainingMsRef.current, TOAST_FADE_MS * 4));
  };

  useEffect(() => {
    if (!toast) return;
    swipeOffset.setValue(0);
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      reduceMotionRef.current = reduced;
    });
  }, [toast, swipeOffset]);

  useEffect(() => () => clearTimer(), []);

  const swipeToDismiss = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-TOAST_SWIPE_ACTIVATION_OFFSET, TOAST_SWIPE_ACTIVATION_OFFSET])
    .failOffsetY([-TOAST_SWIPE_ACTIVATION_OFFSET, TOAST_SWIPE_ACTIVATION_OFFSET])
    .onUpdate((event) => swipeOffset.setValue(event.translationX))
    .onEnd((event) => {
      const isDismissed =
        Math.abs(event.translationX) > TOAST_SWIPE_DISMISS_DISTANCE ||
        Math.abs(event.velocityX) > TOAST_SWIPE_DISMISS_VELOCITY;
      if (!isDismissed) {
        Animated.spring(swipeOffset, { toValue: 0, useNativeDriver: true }).start();
        return;
      }
      if (reduceMotionRef.current) {
        finish(false);
        return;
      }
      const direction = Math.sign(event.translationX || event.velocityX);
      Animated.timing(swipeOffset, { toValue: direction * screenWidth, duration: TOAST_FADE_MS, useNativeDriver: true }).start(
        ({ finished }) => {
          if (finished) finish(false);
        },
      );
    });

  const value = useMemo(() => ({ showToast, dismissToast: () => finish(false) }), [showToast, finish]);
  const toneColor =
    toast?.tone === "destructive" ? colors.destructiveForeground : toast?.tone === "success" ? colors.successForeground : colors.foreground;

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Reanimated.View
          key={toast.toastId}
          entering={whenMotionAllowed(RISE_ENTERING)}
          exiting={whenMotionAllowed(RISE_EXITING)}
          pointerEvents="box-none"
          style={{ position: "absolute", left: SCREEN_GUTTER, right: SCREEN_GUTTER, bottom: insets.bottom + TOAST_BOTTOM_OFFSET }}
        >
          <GestureDetector gesture={swipeToDismiss}>
            <Animated.View style={{ transform: [{ translateX: swipeOffset }] }}>
              <View
                accessible={false}
                onTouchStart={pauseTimer}
                onTouchEnd={resumeTimer}
                onTouchCancel={resumeTimer}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: SPACING.md,
                  paddingHorizontal: SPACING.lg,
                  paddingVertical: SPACING.md,
                  borderRadius: SURFACE_RADIUS,
                  borderCurve: "continuous",
                  backgroundColor: colors.popoverCard,
                  shadowColor: colors.popoverShadow,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 1,
                  shadowRadius: 16,
                  elevation: 6,
                }}
              >
                {toast.tone === "success" ? (
                  <Reanimated.View entering={whenMotionAllowed(TOAST_CHECK_ENTERING)}>
                    <Icon name="success" size={20} color={toneColor} />
                  </Reanimated.View>
                ) : null}
                <AppText accessible size="sm" weight="medium" style={{ flex: 1, color: toneColor }}>
                  {toast.message}
                </AppText>
                {toast.action ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={toast.action.label}
                    hitSlop={SPACING.sm}
                    onPress={() => {
                      const action = toast.action;
                      finish(true);
                      action?.onPress();
                    }}
                    style={{
                      minWidth: MIN_TOUCH_TARGET,
                      minHeight: MIN_TOUCH_TARGET,
                      marginVertical: -SPACING.sm,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <AppText size="sm" weight="bold" style={{ color: colors.primaryText }}>
                      {toast.action.label}
                    </AppText>
                  </Pressable>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("common.dismiss")}
                  hitSlop={SPACING.sm}
                  onPress={() => finish(false)}
                  style={{
                    minWidth: MIN_TOUCH_TARGET,
                    minHeight: MIN_TOUCH_TARGET,
                    marginVertical: -SPACING.sm,
                    marginRight: -SPACING.sm,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="dismiss" size={TOAST_DISMISS_ICON_SIZE} color={colors.mutedForeground} />
                </Pressable>
              </View>
            </Animated.View>
          </GestureDetector>
        </Reanimated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
