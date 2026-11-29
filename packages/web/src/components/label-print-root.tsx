import { LABEL_PRINT_ROOT_ATTRIBUTE } from "@/lib/constants/label-sheets";
import type { LabelPrintRootProps } from "@/lib/interfaces/label-sheets";
import { createPortal } from "react-dom";

export function LabelPrintRoot({ children }: LabelPrintRootProps) {
  return createPortal(
    <div {...{ [LABEL_PRINT_ROOT_ATTRIBUTE]: "" }} className="hidden bg-white print:block">
      {children}
    </div>,
    document.body,
  );
}
