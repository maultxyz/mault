import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_HERO_TITLE_CLASS,
} from "@/lib/constants/marketing-pages";
import type { MarketingHeroProps } from "@/lib/interfaces/marketing-page";
import { cn } from "@/lib/utils";

export function MarketingHero({ title, description, note, children }: MarketingHeroProps) {
  return (
    <section
      className={cn(
        MARKETING_CONTAINER_CLASS,
        "flex flex-col items-start gap-4 pt-12 pb-10 md:pt-20 md:pb-14",
      )}
    >
      <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "max-w-5xl")}>{title}</h1>
      <p className="max-w-2xl text-base/relaxed text-pretty text-foreground/75 md:text-lg/relaxed">
        {description}
      </p>
      <div className="mt-2">{children}</div>
      {note && <p className="max-w-xl text-sm/relaxed text-foreground/70">{note}</p>}
    </section>
  );
}
