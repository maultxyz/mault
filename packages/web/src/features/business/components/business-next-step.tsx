import { IconBadge } from "@/components/icon-badge";
import { Button } from "@/components/ui/button";
import type { BusinessNextStepProps } from "@/lib/interfaces/business";
import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "react-router-dom";

export function BusinessNextStep({
  title,
  description,
  to,
  actionLabel,
  actions,
  icon: StepIcon = IconArrowRight,
}: BusinessNextStepProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-card border bg-card p-3 md:px-2.5 md:py-2">
      <IconBadge aria-hidden size="compact">
        <StepIcon className="size-4" />
      </IconBadge>
      <div className="flex min-w-0 flex-1 basis-52 flex-col">
        <p className="text-sm font-medium">{title}</p>
        {description && <p className="text-xs text-foreground/70">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {actions}
        {to && actionLabel && (
          <Button variant="outline" nativeButton={false} role="link" render={<Link to={to} />}>
            {actionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
