import {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutDown,
  FadeOutUp,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";

export const PRESS_SCALE = 0.97;
export const PRESS_SCALE_SMALL_CONTROL = 0.92;
export const PRESS_IN_SPRING = { mass: 0.6, stiffness: 420, damping: 30 } as const;
export const PRESS_OUT_SPRING = { mass: 0.6, stiffness: 320, damping: 16 } as const;
export const SELECTION_SPRING = { mass: 0.8, stiffness: 320, damping: 28 } as const;

export const CONTENT_REVEAL_ENTERING = FadeIn.duration(220);
export const STEP_FORWARD_ENTERING = FadeInRight.duration(260).easing(Easing.out(Easing.cubic));
export const STEP_BACK_ENTERING = FadeInLeft.duration(260).easing(Easing.out(Easing.cubic));
export const RISE_ENTERING = FadeInDown.springify().mass(0.8).stiffness(260).damping(22);
export const RISE_EXITING = FadeOutDown.duration(140);
export const POP_ENTERING = ZoomIn.springify().mass(0.6).stiffness(320).damping(16);
export const TOAST_CHECK_ENTERING = ZoomIn.delay(90).springify().mass(0.6).stiffness(320).damping(14);
export const ROW_ENTERING = FadeIn.delay(160).duration(160);
export const ROW_EXITING = FadeOut.duration(100);
export const ROW_LAYOUT = LinearTransition.delay(70).duration(220).easing(Easing.out(Easing.cubic));
export const ROLLING_CHARACTER_EXITING = FadeOutUp.duration(110);
export const ROLLING_CHARACTER_ENTER_MS = 260;
export const ROLLING_CHARACTER_ENTER_DELAY_MS = 70;
export const ROLLING_CHARACTER_STAGGER_MS = 16;
export const ROLLING_CHARACTER_EASING = Easing.out(Easing.cubic);
export const ROLLING_CHARACTER_WIDTH_RATIO = 0.62;

export const DRAW_IN_DURATION_MS = 700;
export const DRAW_IN_EASING = Easing.out(Easing.cubic);

export const CELEBRATION_DURATION_MS = 750;
export const CELEBRATION_DELAY_MS = 120;
export const CELEBRATION_PIECES = [
  { angleDegrees: -90, distance: 58, size: 8 },
  { angleDegrees: -52, distance: 66, size: 6 },
  { angleDegrees: -14, distance: 58, size: 8 },
  { angleDegrees: 28, distance: 64, size: 6 },
  { angleDegrees: 66, distance: 56, size: 7 },
  { angleDegrees: 114, distance: 56, size: 7 },
  { angleDegrees: 152, distance: 64, size: 6 },
  { angleDegrees: 194, distance: 58, size: 8 },
  { angleDegrees: 232, distance: 66, size: 6 },
] as const;

export const REFRESHING_LIST_ENTER_DELAY_MS = 150;
