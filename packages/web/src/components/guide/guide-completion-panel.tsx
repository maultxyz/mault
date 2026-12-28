import { IconBadge } from "@/components/icon-badge";
import type { GuideCompletionPanelProps } from "@/lib/interfaces/guide";
import { IconConfetti } from "@tabler/icons-react";

export function GuideCompletionPanel({
  id,
  isComplete,
  title,
  description,
  actions,
}: GuideCompletionPanelProps) {
  return (
    <div role="status" className="mt-4 empty:hidden">
      {isComplete && (
        <div
          id={id}
          tabIndex={-1}
          className="flex scroll-mt-28 flex-col gap-3 rounded-card border bg-card p-4 outline-none animate-in fade-in duration-200 motion-reduce:animate-none md:flex-row md:items-center md:p-5"
        >
          <IconBadge size="lg" aria-hidden>
            <IconConfetti />
          </IconBadge>
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-base font-semibold">{title}</h3>
            <div className="mt-0.5 max-w-2xl text-sm/relaxed text-foreground/70">
              {description}
            </div>
          </div>
          {actions && <div className="flex flex-wrap gap-1.5">{actions}</div>}
        </div>
      )}
    </div>
  );
}
