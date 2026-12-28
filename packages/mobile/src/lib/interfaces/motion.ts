import type { ReactNode } from "react";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import type { CELEBRATION_PIECES } from "@/lib/constants/motion";
import type { AppTextProps, IconBadgeProps } from "@/lib/interfaces/ui";

export interface PressableScaleProps extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
}

export interface RollingTextProps extends Omit<AppTextProps, "children" | "size"> {
  value: string;
  size: NonNullable<AppTextProps["size"]>;
  maxWidth: number;
}

export interface DrawInRevealProps {
  children: ReactNode;
  width: number;
  coverColor: string;
  style?: StyleProp<ViewStyle>;
}

export interface ArrivingIconBadgeProps extends IconBadgeProps {
  celebrates?: boolean;
}

export interface CelebrationPieceProps {
  progress: SharedValue<number>;
  piece: (typeof CELEBRATION_PIECES)[number];
  color: string;
}
