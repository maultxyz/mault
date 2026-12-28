import type { ReactNode } from "react";
import type { IconBadgeProps, IconName } from "@/lib/interfaces/ui";

export interface SetupGuideStepLayoutProps {
  icon: IconName;
  iconTone?: IconBadgeProps["tone"];
  title: string;
  description: string;
  celebrates?: boolean;
  children?: ReactNode;
}
