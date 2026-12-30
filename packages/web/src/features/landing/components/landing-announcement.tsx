import type { LandingAnnouncementProps } from "@/lib/interfaces/landing";

export function LandingAnnouncement({ icon: AnnouncementIcon, title, children }: LandingAnnouncementProps) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/8 px-4 py-3 text-base/relaxed md:items-center">
      <AnnouncementIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary md:mt-0" />
      <div className="flex flex-col gap-x-3 lg:flex-row">
        <h2 className="shrink-0 font-semibold">{title}</h2>
        <p className="text-foreground/75">{children}</p>
      </div>
    </div>
  );
}
