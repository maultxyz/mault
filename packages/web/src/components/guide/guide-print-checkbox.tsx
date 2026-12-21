import type { GuidePrintCheckboxProps } from "@/lib/interfaces/guide";
import { IconCheck } from "@tabler/icons-react";

export function GuidePrintCheckbox({ isChecked }: GuidePrintCheckboxProps) {
  return (
    <span
      aria-hidden
      className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-sm border-2 border-foreground"
    >
      {isChecked && <IconCheck className="size-3" stroke={3} />}
    </span>
  );
}
