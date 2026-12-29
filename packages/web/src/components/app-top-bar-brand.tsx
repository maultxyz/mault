import { SmallBrandIcon } from "@/components/small-brand-icon";
import {
  SIDEBAR_WIDTH_CLASS,
  SIDEBAR_WIDTH_TRANSITION_CLASS,
} from "@/lib/constants/nav";
import { SITE_NAME } from "@/lib/constants/seo";
import { useSidebarExpanded } from "@/lib/sidebar-item";
import { cn } from "@/lib/utils";

export function AppTopBarBrand() {
  const [isSidebarExpanded] = useSidebarExpanded();

  return (
    <div
      className={cn(
        "-ml-1.5 flex shrink-0 items-center gap-1.5 overflow-hidden pl-2.5",
        SIDEBAR_WIDTH_TRANSITION_CLASS,
        isSidebarExpanded ? SIDEBAR_WIDTH_CLASS.expanded : SIDEBAR_WIDTH_CLASS.collapsed,
      )}
    >
      <SmallBrandIcon className="text-black dark:text-white" />
      <span
        aria-hidden={!isSidebarExpanded}
        className={cn(
          "font-heading text-sm font-semibold text-foreground transition-opacity duration-200 motion-reduce:transition-none",
          !isSidebarExpanded && "opacity-0",
        )}
      >
        {SITE_NAME}
      </span>
    </div>
  );
}
