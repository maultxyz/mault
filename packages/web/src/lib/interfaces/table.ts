import type { ComponentProps } from "react";

export interface TableProps extends ComponentProps<"table"> {
  stickyHeaderTop?: string;
}
