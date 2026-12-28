import { createWidget } from "expo-widgets";
import { EMPTY_TASKS_WIDGET_PROPS, TASKS_WIDGET_NAME } from "@/lib/constants/widgets";
import type { TasksWidgetProps } from "@/lib/interfaces/widgets";
import { maultWidgetLayout } from "./mault-widget-layout";

export const tasksWidget = createWidget<TasksWidgetProps>(TASKS_WIDGET_NAME, maultWidgetLayout, EMPTY_TASKS_WIDGET_PROPS);
