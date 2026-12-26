import type { SliderKey } from "@/lib/interfaces/calibration";

export function defaultSliderValues(modules: number[]): Record<SliderKey, number> {
  const vals = {} as Record<SliderKey, number>;
  for (const m of modules) {
    vals[`${m}:bottom`] = 307;
    vals[`${m}:paddle`] = 307;
    vals[`${m}:pusher`] = 307;
  }
  return vals;
}
