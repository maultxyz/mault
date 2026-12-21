import { Button } from "@/components/ui/button";
import type { GuidePrintButtonProps } from "@/lib/interfaces/guide";
import { IconPrinter } from "@tabler/icons-react";

export function GuidePrintButton({ label, onPrint, className }: GuidePrintButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="marketing"
      className={className}
      onClick={onPrint}
    >
      <IconPrinter />
      {label}
    </Button>
  );
}
