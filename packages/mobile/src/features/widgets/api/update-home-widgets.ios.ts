import { collectionValueWidget } from "@/features/widgets/components/collection-value-widget";
import { priceMoversWidget } from "@/features/widgets/components/price-movers-widget";
import { scannerActivityWidget } from "@/features/widgets/components/scanner-activity-widget";
import { scanTotalWidget } from "@/features/widgets/components/scan-total-widget";
import { shopWidget } from "@/features/widgets/components/shop-widget";
import { showcaseWidget } from "@/features/widgets/components/showcase-widget";
import { tasksWidget } from "@/features/widgets/components/tasks-widget";
import { WIDGET_COLLECTION_PARAMETER } from "@/lib/constants/widgets";
import type { HomeWidgetSnapshots } from "@/lib/interfaces/widgets";

const lastSnapshots = new Map<string, string>();

function changedSince(key: string, value: unknown): boolean {
  const serialized = JSON.stringify(value);
  if (lastSnapshots.get(key) === serialized) return false;
  lastSnapshots.set(key, serialized);
  return true;
}

export function updateHomeWidgets(snapshots: HomeWidgetSnapshots): void {
  const { collectionOptions } = snapshots;
  if (collectionOptions.other.length > 0 && changedSince("collectionOptions", collectionOptions)) {
    collectionValueWidget.setConfigurationParameterEnum(WIDGET_COLLECTION_PARAMETER, collectionOptions.collectionValue);
    for (const widget of [priceMoversWidget, showcaseWidget]) {
      widget.setConfigurationParameterEnum(WIDGET_COLLECTION_PARAMETER, collectionOptions.other);
    }
  }
  const { collectionValue, priceMovers, showcase, tasks, shop, scanTotal } = snapshots;
  if (collectionValue && changedSince("collectionValue", collectionValue)) {
    collectionValueWidget.updateSnapshot(collectionValue);
  }
  if (priceMovers && changedSince("priceMovers", priceMovers)) priceMoversWidget.updateSnapshot(priceMovers);
  if (showcase && changedSince("showcase", showcase)) showcaseWidget.updateSnapshot(showcase);
  if (tasks && changedSince("tasks", tasks)) tasksWidget.updateSnapshot(tasks);
  if (shop && changedSince("shop", shop)) shopWidget.updateSnapshot(shop);
  if (scanTotal && changedSince("scanTotal", scanTotal)) scanTotalWidget.updateSnapshot(scanTotal);
  if (snapshots.scannerActivity && changedSince("scannerActivity", snapshots.scannerActivity)) {
    scannerActivityWidget.updateTimeline(snapshots.scannerActivity);
  }
}
