import {
  ORG_PROFILE_PUBLIC_SHOWCASE_COLUMNS,
  ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS,
} from "@/lib/constants/org-profile";
import { cn } from "@/lib/utils";

export function showcaseGridClass(cardCount: number): string {
  const columns = ORG_PROFILE_PUBLIC_SHOWCASE_COLUMNS.find(({ maxCards }) => cardCount <= maxCards);
  return cn(ORG_PROFILE_PUBLIC_SHOWCASE_GRID_CLASS, columns?.className);
}
