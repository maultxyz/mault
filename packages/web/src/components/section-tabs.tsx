import {
  TAB_ACTIVE_CLASS,
  TAB_CLASS,
  TAB_INACTIVE_CLASS,
  TAB_INDICATOR_CLASS,
} from "@/lib/constants/nav";
import type { SectionTabsProps } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";
import { NavLink } from "react-router-dom";

export function SectionTabs({ label, items, dataTour }: SectionTabsProps) {
  return (
    <nav
      aria-label={label}
      data-tour={dataTour}
      className="flex shrink-0 items-end gap-4 overflow-x-auto overflow-y-hidden max-md:gap-6"
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            cn(TAB_CLASS, "mb-0 shrink-0", isActive ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS)
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <span aria-hidden className={TAB_INDICATOR_CLASS} />}
              {item.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
