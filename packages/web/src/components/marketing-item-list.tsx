import { MARKETING_ITEM_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import type { MarketingItemListProps } from "@/lib/interfaces/marketing-page";
import { cn } from "@/lib/utils";

export function MarketingItemList({ items }: MarketingItemListProps) {
  return (
    <ul
      className={cn(
        "grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2",
        items.length % 3 === 0 && "lg:grid-cols-3",
      )}
    >
      {items.map((item) => (
        <li key={item.title} className="bg-background p-6 md:p-8">
          <h3 className={MARKETING_ITEM_TITLE_CLASS}>{item.title}</h3>
          <p className="mt-2 max-w-xl text-base/relaxed text-pretty text-foreground/75">{item.description}</p>
        </li>
      ))}
    </ul>
  );
}
