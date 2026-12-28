import { QUICK_ADD_NO_LOCATION } from "@/lib/constants/cards";

export function storedTextOrEmpty(stored: string | null): string {
  return stored ?? "";
}

export function storedLocationOrNone(stored: string | null): string {
  return stored ?? QUICK_ADD_NO_LOCATION;
}
