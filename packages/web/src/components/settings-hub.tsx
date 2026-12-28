import { IconBadge } from "@/components/icon-badge";
import { PlanLockTag } from "@/components/plan-lock-tag";
import type { SettingsHubProps } from "@/lib/interfaces/settings-section";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

export function SettingsHub({ label, groups }: SettingsHubProps) {
  return (
    <nav aria-label={label} className="flex flex-col gap-4">
      {groups.map((group) => (
        <section
          key={group.key}
          aria-labelledby={`settings-hub-${group.key}`}
          className="flex flex-col gap-2 border-t pt-4 first:border-t-0 first:pt-0"
        >
          <h2 id={`settings-hub-${group.key}`} className="font-heading text-sm font-semibold">
            {group.label}
          </h2>
          <ul className="-mx-2 grid gap-x-4 gap-y-1 @xl:grid-cols-2 @4xl:grid-cols-3">
            {group.items.map(({ to, icon: ItemIcon, label: itemLabel, description, lock }) => (
              <li
                key={to}
                className={cn(
                  "relative flex items-start gap-3 rounded-lg p-2 transition-colors",
                  !lock?.isDisabled && "hover:bg-foreground/6",
                )}
              >
                <IconBadge aria-hidden>
                  <ItemIcon className="size-4" />
                </IconBadge>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    {lock?.isDisabled ? (
                      <span
                        role="link"
                        tabIndex={0}
                        aria-disabled="true"
                        className="text-sm font-medium text-foreground/70"
                      >
                        {itemLabel}
                      </span>
                    ) : (
                      <Link
                        to={to}
                        className="text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:outline-2 focus-visible:after:outline-ring"
                      >
                        {itemLabel}
                      </Link>
                    )}
                    {lock && <PlanLockTag label={lock.tag} />}
                  </span>
                  <span className="text-xs text-foreground/70">{description}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}
