import { MARKETING_BAND_TONE_CLASSES } from "@/lib/constants/marketing-pages";
import type { MarketingSectionHeaderProps } from "@/lib/interfaces/marketing-section-header";
import { cn } from "@/lib/utils";

export function MarketingSectionHeader({
  tone = "plain",
  eyebrow,
  heading,
  subtitle,
}: MarketingSectionHeaderProps) {
  const toneClasses = MARKETING_BAND_TONE_CLASSES[tone];
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
      <p className={cn("font-heading text-sm font-medium tracking-widest uppercase", toneClasses.eyebrow)}>
        {eyebrow}
      </p>
      <h2 className={cn("font-heading text-4xl leading-[1.05] font-semibold tracking-tight text-balance md:text-5xl", toneClasses.heading)}>
        {heading}
      </h2>
      <p className={cn("max-w-2xl text-base/relaxed md:text-lg/relaxed", toneClasses.body)}>
        {subtitle}
      </p>
    </div>
  );
}
