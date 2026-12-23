import { PlanLockTag } from "@/components/plan-lock-tag";
import { useSlidingSidebarSelection } from "@/hooks/use-sliding-sidebar-selection";
import { PAGE_TITLE_CLASS } from "@/lib/constants/nav";
import type { SectionNavProps } from "@/lib/interfaces/nav";
import { sidebarItemClassName } from "@/lib/sidebar-item";
import { cn } from "@/lib/utils";
import { Fragment } from "react";
import { NavLink } from "react-router-dom";

export function SectionNav({
  title,
  subtitle,
  items,
  className,
  "data-tour": dataTour,
}: SectionNavProps) {
  const navRef = useSlidingSidebarSelection<HTMLElement>();
  return (
    <nav
      ref={navRef}
      aria-label={title}
      className={cn(
        "flex items-center gap-1 p-2 border-b bg-sidebar/70 overflow-x-auto shrink-0",
        "lg:flex-col lg:gap-0.5 lg:items-stretch lg:min-h-0 lg:h-full lg:overflow-x-visible lg:overflow-y-auto lg:border-b-0 lg:border-r",
        className,
      )}
      data-tour={dataTour}
    >
      <div className="px-1.5 shrink-0 lg:pt-1 lg:pb-2">
        <p className={cn(PAGE_TITLE_CLASS, "whitespace-nowrap")}>
          {title}
        </p>
        <p className="hidden lg:block text-xs text-foreground/70">
          {subtitle}
        </p>
      </div>
      {items.map((item) => (
        <Fragment key={item.to}>
          {item.groupLabel && (
            <p className="hidden px-2.5 pt-3 pb-1 text-xs font-semibold text-foreground/70 first-of-type:pt-1 lg:block">
              {item.groupLabel}
            </p>
          )}
          {item.disabled ? (
            <span
              key={item.to}
              role="link"
              tabIndex={0}
              aria-disabled="true"
              className={cn(
                sidebarItemClassName({ isActive: false }),
                "shrink-0 cursor-not-allowed justify-start gap-2 px-2.5 border-0 text-foreground/40 hover:bg-transparent hover:text-foreground/40 lg:w-full",
              )}
            >
              {item.icon}
              <span className="whitespace-nowrap lg:truncate">{item.label}</span>
              {item.lockTag && (
                <PlanLockTag label={item.lockTag} className="ml-auto" />
              )}
            </span>
          ) : (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  sidebarItemClassName({ isActive }),
                  "shrink-0 justify-start gap-2 px-2.5 border-0 lg:w-full",
                )
              }
            >
              {item.icon}
              <span className="whitespace-nowrap lg:truncate">{item.label}</span>
              {item.lockTag && (
                <PlanLockTag label={item.lockTag} className="ml-auto" />
              )}
            </NavLink>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
