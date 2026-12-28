import { createWidget } from "expo-widgets";
import { EMPTY_SHOWCASE_WIDGET_PROPS, SHOWCASE_WIDGET_NAME } from "@/lib/constants/widgets";
import type { CollectionWidgetConfiguration, WidgetCardListProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const showcaseWidget = createWidget<WidgetCardListProps, CollectionWidgetConfiguration>(SHOWCASE_WIDGET_NAME, maultWidgetLayout, EMPTY_SHOWCASE_WIDGET_PROPS);
