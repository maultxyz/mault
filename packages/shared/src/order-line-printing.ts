import { ORDER_LINE_SET_CODE_PREFIX_PATTERN } from "./constants/business.constant";

export function setNameKey(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function setNameKeyWithoutCode(value: string | null | undefined): string | null {
  const name = value?.trim() ?? "";
  if (!ORDER_LINE_SET_CODE_PREFIX_PATTERN.test(name)) return null;
  return setNameKey(name.replace(ORDER_LINE_SET_CODE_PREFIX_PATTERN, "")) || null;
}

export function collectorNumberKey(value: string | null | undefined): string | null {
  const number = value?.trim().toLowerCase();
  return number ? number.split("/")[0].trim().replace(/^0+/, "") : null;
}
