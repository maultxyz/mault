import { Button } from "@/components/ui/button";
import type { GuidePrintButtonProps } from "@/lib/interfaces/guide";
import { IconPrinter } from "@tabler/icons-react";

export function GuidePrintButton({
  label,
  onPrint,
  className,
  size = "marketing",
  variant = "outline",
}: GuidePrintButtonProps) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={onPrint}
    >
      <IconPrinter />
      {label}
    </Button>
  );
}
