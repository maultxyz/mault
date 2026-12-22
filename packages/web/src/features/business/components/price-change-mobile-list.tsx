import { MobileListRow } from "@/components/mobile-list-row";
import {
  PriceChangeAmount,
  PriceChangePrice,
} from "@/features/business/components/price-change-cells";
import { formatDateTime } from "@/features/business/lib/format";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type { PriceChangeMobileListProps } from "@/lib/interfaces/business";

export function PriceChangeMobileList({ entries, reasonOf, onOpenCard }: PriceChangeMobileListProps) {
  return (
    <div className={MOBILE_LIST_CLASS}>
      {entries.map((change) => {
        const printing = [change.setCode?.toUpperCase(), change.collectorNumber && `#${change.collectorNumber}`]
          .filter(Boolean)
          .join(" ");
        const scanId = change.scanId;
        const collectionGuid = change.collectionGuid;
        return (
          <MobileListRow
            key={change.id}
            label={change.cardName}
            description={[printing, reasonOf(change), formatDateTime(change.changedAt)]
              .filter(Boolean)
              .join(" · ")}
            trailing={
              <span className="flex shrink-0 flex-col items-end gap-0.5 text-right tabular-nums">
                <span className="font-medium">
                  <PriceChangePrice price={change.nextPrice} currency={change.currency} />
                </span>
                <span className="text-xs font-normal text-foreground/70">
                  <PriceChangeAmount change={change} />
                </span>
              </span>
            }
            onClick={
              scanId && collectionGuid ? () => onOpenCard({ collectionGuid, scanId }) : undefined
            }
          />
        );
      })}
    </div>
  );
}
