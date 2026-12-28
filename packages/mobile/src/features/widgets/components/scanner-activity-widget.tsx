import { createWidget } from "expo-widgets";
import { EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS, SCANNER_ACTIVITY_WIDGET_NAME } from "@/lib/constants/widgets";
import type { ScannerActivityWidgetProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const scannerActivityWidget = createWidget<ScannerActivityWidgetProps>(SCANNER_ACTIVITY_WIDGET_NAME, maultWidgetLayout, EMPTY_SCANNER_ACTIVITY_WIDGET_PROPS);
