import { createWidget } from "expo-widgets";
import { EMPTY_COLLECTION_VALUE_WIDGET_PROPS, COLLECTION_VALUE_WIDGET_NAME } from "@/lib/constants/widgets";
import type { CollectionValueWidgetProps, CollectionWidgetConfiguration } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const collectionValueWidget = createWidget<CollectionValueWidgetProps, CollectionWidgetConfiguration>(COLLECTION_VALUE_WIDGET_NAME, maultWidgetLayout, EMPTY_COLLECTION_VALUE_WIDGET_PROPS);
