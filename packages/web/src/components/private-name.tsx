import { PrivateLockIcon } from "@/components/private-lock-icon";
import type { PrivateNameProps } from "@/lib/interfaces/private-inventory";

export function PrivateName({ name, isPrivate }: PrivateNameProps) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate">{name}</span>
      <PrivateLockIcon isPrivate={isPrivate} />
    </span>
  );
}
