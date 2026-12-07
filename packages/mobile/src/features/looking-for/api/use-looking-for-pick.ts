import { useSyncExternalStore } from "react";
import { readLookingForPick, subscribeToLookingForPick } from "@/features/looking-for/lib/looking-for-pick";
import type { LookingForPick } from "@/lib/interfaces/looking-for";

export function useLookingForPick(): LookingForPick {
  return useSyncExternalStore(subscribeToLookingForPick, readLookingForPick);
}
