import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { InfoTooltipProps } from "@/lib/interfaces/info-tooltip";
import { IconInfoCircle } from "@tabler/icons-react";

export function InfoTooltip({ description }: InfoTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger className="text-foreground/70 transition-colors hover:text-foreground">
        <IconInfoCircle className="size-3.5" />
        <span className="sr-only">{description}</span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{description}</TooltipContent>
    </Tooltip>
  );
}
