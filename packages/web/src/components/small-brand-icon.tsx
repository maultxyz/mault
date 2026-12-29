import { cn } from "@/lib/utils";

export function SmallBrandIcon({ className }: { className?: string }) {
  return <span aria-hidden className={cn("brand-icon-small block shrink-0", className)} />;
}
