import { IconBadge } from "@/components/icon-badge";
import type { RuleOutputPanelProps } from "@/lib/interfaces/led-rules";
import { useId } from "react";

export function RuleOutputPanel({
  icon: PanelIcon,
  title,
  description,
  action,
  children,
}: RuleOutputPanelProps) {
  const headingId = useId();
  const descriptionId = useId();
  return (
    <section
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      className="flex flex-col gap-3 rounded-lg border p-3"
    >
      <div className="flex items-center gap-3">
        <IconBadge size="compact" tone="neutral" aria-hidden>
          <PanelIcon className="size-4" />
        </IconBadge>
        <div className="flex min-w-0 flex-1 flex-col">
          <h4 id={headingId} className="text-sm font-semibold">
            {title}
          </h4>
          <p id={descriptionId} className="text-xs text-foreground/70">
            {description}
          </p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
