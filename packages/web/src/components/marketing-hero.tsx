import {
  MARKETING_CONTAINER_CLASS,
  MARKETING_HERO_TITLE_CLASS,
} from "@/lib/constants/marketing-pages";
import type { MarketingHeroProps } from "@/lib/interfaces/marketing-page";
import { cn } from "@/lib/utils";

export function MarketingHero({ title, status, description, note, children }: MarketingHeroProps) {
  return (
    <section
      className={cn(
        MARKETING_CONTAINER_CLASS,
        "flex flex-col items-start gap-5 pt-12 pb-10 md:pt-24 md:pb-14",
      )}
    >
      {status}
      <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "max-w-5xl")}>{title}</h1>
      <p className="max-w-2xl text-lg/relaxed text-foreground/75 md:text-xl/relaxed">
        {description}
      </p>
      {children}
      {note && <p className="max-w-xl text-sm/relaxed text-foreground/70">{note}</p>}
    </section>
  );
}
