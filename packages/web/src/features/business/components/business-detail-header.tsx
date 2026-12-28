import type { BusinessDetailHeaderProps } from "@/lib/interfaces/business";

export function BusinessDetailHeader({ title, badges, meta, actions }: BusinessDetailHeaderProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 md:sticky md:-top-2 md:z-10 md:-mx-3 md:-mt-2 md:border-b md:bg-background md:px-3 md:py-2">
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <h2 className="min-w-0 truncate font-heading text-lg font-semibold md:text-base">{title}</h2>
          {badges}
        </div>
        {meta && <p className="text-xs text-foreground/70">{meta}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </div>
  );
}
