import { cn } from "@/lib/utils";
import { GUIDE_PAGE_GUTTER_CLASS } from "@/lib/constants/guide";
import { MARKETING_HERO_TITLE_CLASS } from "@/lib/constants/marketing-pages";
import type { GuideHeroProps } from "@/lib/interfaces/guide";

export function GuideHero({
  title,
  description,
  children,
}: GuideHeroProps) {
  return (
    <section className={cn(GUIDE_PAGE_GUTTER_CLASS, "pt-12 pb-4 md:pt-16")}>
      <h1 className={cn(MARKETING_HERO_TITLE_CLASS, "max-w-4xl")}>
        {title}
      </h1>
      {description && (
        <p className="mt-5 max-w-2xl text-lg/relaxed text-foreground/75 md:text-xl/relaxed">
          {description}
        </p>
      )}
      {children}
    </section>
  );
}
