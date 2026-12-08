import type { DetailSectionProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";

export function DetailSection({
  title,
  children,
  className,
}: DetailSectionProps) {
  return (
    <section
      className={cn(
        "flex flex-col gap-2 border-t pt-4 first:border-t-0 first:pt-0 md:pt-3",
        className,
      )}
    >
      <h3 className="font-heading text-sm font-semibold text-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}
