import type { LoadingResultsProps } from "@/lib/interfaces/loading";
import { cn } from "@/lib/utils";
import { IconLoader2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function LoadingResults({
  isLoading,
  isAnnounced = true,
  stickyTop = "0px",
  className,
  contentClassName,
  children,
}: LoadingResultsProps) {
  const { t } = useTranslation("common");
  return (
    <div aria-busy={isLoading} className={cn("min-w-0", className)}>
      {isAnnounced && (
        <span role="status" className="sr-only">
          {isLoading ? t("a11y.loadingResults") : ""}
        </span>
      )}
      {isLoading && (
        <div
          aria-hidden
          style={{ top: stickyTop }}
          className="pointer-events-none sticky z-20 flex h-0 justify-center animate-in fade-in fill-mode-backwards delay-150 duration-150 motion-reduce:animate-none"
        >
          <span className="mt-3 flex h-8 items-center gap-2 rounded-full border bg-popover px-3 text-sm font-medium whitespace-nowrap text-popover-foreground shadow-md">
            <IconLoader2 className="size-4 animate-spin motion-reduce:animate-none" />
            {t("a11y.loadingResults")}
          </span>
        </div>
      )}
      <div
        className={cn(
          "transition-opacity duration-150 motion-reduce:transition-none",
          contentClassName,
          isLoading && "opacity-60",
        )}
      >
        {children}
      </div>
    </div>
  );
}
