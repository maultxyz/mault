import type { MarketingStepListProps } from "@/lib/interfaces/marketing-page";

export function MarketingStepList({ items, firstStepAction }: MarketingStepListProps) {
  return (
    <ol className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, index) => (
        <li key={item.title} className="flex flex-col gap-2 bg-background p-6 md:p-8">
          <span
            aria-hidden
            className="mb-4 font-heading text-5xl font-semibold tracking-tight text-brand-purple tabular-nums md:mb-8"
          >
            {index + 1}
          </span>
          <h3 className="font-heading text-lg font-semibold tracking-tight">{item.title}</h3>
          <p className="text-base/relaxed text-foreground/75">{item.description}</p>
          {index === 0 && firstStepAction}
        </li>
      ))}
    </ol>
  );
}
