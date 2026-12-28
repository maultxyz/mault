import { Button } from "@/components/ui/button";
import type { PublicComposerEmptyProps } from "@/lib/interfaces/public-cards";
import { IconCards } from "@tabler/icons-react";

export function PublicComposerEmpty({ message, actionLabel, onAction }: PublicComposerEmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-foreground/6 p-6 text-center">
      <IconCards className="size-5 text-foreground/70" aria-hidden />
      <p className="text-xs text-foreground/70">{message}</p>
      <Button type="button" variant="outline" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}
