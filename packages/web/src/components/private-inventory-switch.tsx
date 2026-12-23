import { IconLock } from "@tabler/icons-react";
import { Switch } from "@/components/ui/switch";
import type { PrivateInventorySwitchProps } from "@/lib/interfaces/private-inventory";

export function PrivateInventorySwitch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: PrivateInventorySwitchProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-center gap-2 text-xs font-medium">
          <IconLock aria-hidden className="size-3.5 text-foreground/70" />
          {label}
        </label>
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          aria-describedby={`${id}-description`}
        />
      </div>
      <p id={`${id}-description`} className="text-2xs text-foreground/70">
        {description}
      </p>
    </div>
  );
}
