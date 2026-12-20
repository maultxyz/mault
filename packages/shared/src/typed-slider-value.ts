import type { TypedSliderValueBounds } from "./interfaces/typed-slider-value.interface";

export function formatTypedSliderValue(value: number, decimals = 0): string {
  return Number(value.toFixed(decimals)).toString();
}

export function typedSliderValue(
  text: string,
  { min, max, decimals = 0 }: TypedSliderValueBounds,
): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return null;
  const typed = Number(trimmed);
  if (!Number.isFinite(typed)) return null;
  return Number(Math.min(max, Math.max(min, typed)).toFixed(decimals));
}
