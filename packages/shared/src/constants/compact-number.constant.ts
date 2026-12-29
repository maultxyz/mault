export const COMPACT_NUMBER_MIN_VALUE = 1000;

export const COMPACT_NUMBER_UNITS = [
  { divisor: 1e3, suffix: "k" },
  { divisor: 1e6, suffix: "M" },
  { divisor: 1e9, suffix: "B" },
] as const;

export const COMPACT_NUMBER_WHOLE_DIGITS_FROM = 100;

export const FIVE_DIGIT_COUNT_MAX_DIGITS = 5;
export const FIVE_DIGIT_COUNT_THOUSANDS_FROM = 100_000;
export const FIVE_DIGIT_COUNT_MILLIONS_FROM = 1_000_000;
export const FIVE_DIGIT_COUNT_MILLIONS_MAX_FRACTION_DIGITS = 3;

export const COMPACT_PRICE_LOCALE = "en-US";
