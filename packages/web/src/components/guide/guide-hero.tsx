import { cn } from "@/lib/utils";
import { GUIDE_PAGE_GUTTER_CLASS } from "@/lib/constants/guide";
import { MARKETING_HERO_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import type { GuideHeroProps } from "@/lib/interfaces/guide";

export function GuideHero({
  eyebrow,
  title,
  description,
  children,
}: GuideHeroProps) {
  return (
    <section className={cn(GUIDE_PAGE_GUTTER_CLASS, "pt-10 pb-2 md:pt-12")}>
      <p className="font-heading text-sm font-medium text-primary">
        {eyebrow}
      </p>
      <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "mt-4 max-w-4xl")}>
        {title}
      </h1>
      {description && (
        <p className="mt-4 max-w-xl text-base/relaxed text-foreground/70 md:text-lg/relaxed">
          {description}
        </p>
      )}
      {children}
    </section>
  );
}
