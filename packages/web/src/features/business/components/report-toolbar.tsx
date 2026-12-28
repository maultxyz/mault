import { useIsMobile } from "@/hooks/use-is-mobile";
import type { ReportToolbarProps } from "@/lib/interfaces/business";

export function ReportToolbar({ leading, filters, action, dataTour }: ReportToolbarProps) {
  const isMobile = useIsMobile();
  if (isMobile) {
    return (
      <div data-tour={dataTour} className="flex flex-col gap-2">
        {(leading || action) && (
          <div className="flex items-center gap-2">
            {leading && <div className="min-w-0 flex-1">{leading}</div>}
            {action}
          </div>
        )}
        {filters}
      </div>
    );
  }
  return (
    <div data-tour={dataTour} className="flex flex-wrap items-center gap-1.5">
      {leading}
      {filters}
      {action && <div className="ml-auto flex items-center gap-1.5">{action}</div>}
    </div>
  );
}
