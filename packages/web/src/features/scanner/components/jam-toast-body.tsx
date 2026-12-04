import { Button } from "@/components/ui/button";
import type { JamToastBodyProps } from "@/lib/interfaces/scanner";

export function JamToastBody({
  description,
  dropLabel,
  markClearedLabel,
  recalibrateLabel,
  onDrop,
  onMarkCleared,
  onRecalibrate,
}: JamToastBodyProps) {
  return (
    <div className="flex flex-col gap-2">
      <span>{description}</span>
      <div className="flex flex-wrap justify-end gap-1.5">
        {onRecalibrate && recalibrateLabel && (
          <Button type="button" variant="ghost" onClick={onRecalibrate}>
            {recalibrateLabel}
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onDrop}>
          {dropLabel}
        </Button>
        <Button type="button" onClick={onMarkCleared}>
          {markClearedLabel}
        </Button>
      </div>
    </div>
  );
}
