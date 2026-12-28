import { createWidget } from "expo-widgets";
import { EMPTY_SHOP_WIDGET_PROPS, SHOP_WIDGET_NAME } from "@/lib/constants/widgets";
import type { ShopWidgetProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const shopWidget = createWidget<ShopWidgetProps>(SHOP_WIDGET_NAME, maultWidgetLayout, EMPTY_SHOP_WIDGET_PROPS);
