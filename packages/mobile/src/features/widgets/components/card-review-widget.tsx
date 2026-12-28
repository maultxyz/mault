import { createWidget } from "expo-widgets";
import { EMPTY_CARD_REVIEW_WIDGET_PROPS, CARD_REVIEW_WIDGET_NAME } from "@/lib/constants/widgets";
import type { CardReviewWidgetProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const cardReviewWidget = createWidget<CardReviewWidgetProps>(CARD_REVIEW_WIDGET_NAME, maultWidgetLayout, EMPTY_CARD_REVIEW_WIDGET_PROPS);
