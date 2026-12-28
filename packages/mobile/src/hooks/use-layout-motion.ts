import { useReducedMotion } from "react-native-reanimated";

export function useLayoutMotion() {
  const reduceMotion = useReducedMotion();
  return function whenMotionAllowed<Motion>(motion: Motion): Motion | undefined {
    return reduceMotion ? undefined : motion;
  };
}
