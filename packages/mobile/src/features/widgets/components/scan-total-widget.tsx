import { createWidget } from "expo-widgets";
import { EMPTY_SCAN_TOTAL_WIDGET_PROPS, SCAN_TOTAL_WIDGET_NAME } from "@/lib/constants/widgets";
import type { ScanTotalWidgetProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const scanTotalWidget = createWidget<ScanTotalWidgetProps>(SCAN_TOTAL_WIDGET_NAME, maultWidgetLayout, EMPTY_SCAN_TOTAL_WIDGET_PROPS);
