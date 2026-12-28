import { createWidget } from "expo-widgets";
import { EMPTY_PRICE_MOVERS_WIDGET_PROPS, PRICE_MOVERS_WIDGET_NAME } from "@/lib/constants/widgets";
import type { CollectionWidgetConfiguration, WidgetCardListProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const priceMoversWidget = createWidget<WidgetCardListProps, CollectionWidgetConfiguration>(PRICE_MOVERS_WIDGET_NAME, maultWidgetLayout, EMPTY_PRICE_MOVERS_WIDGET_PROPS);
