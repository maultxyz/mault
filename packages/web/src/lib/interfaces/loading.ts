import type { ReactNode } from "react";

export interface LoadingResultsProps {
  isLoading: boolean;
  isAnnounced?: boolean;
  stickyTop?: string;
  className?: string;
  contentClassName?: string;
  children: ReactNode;
}
