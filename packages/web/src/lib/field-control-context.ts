import type { FieldControlState } from "@/lib/interfaces/field-control";
import { createContext, useContext } from "react";

export const FieldControlContext = createContext<FieldControlState | null>(
  null,
);

export function useFieldControlAttributes(describedBy?: string) {
  const fieldControl = useContext(FieldControlContext);
  if (!fieldControl?.isInvalid) return {};
  return {
    "aria-invalid": true,
    "aria-describedby": [describedBy, fieldControl.errorId].filter(Boolean).join(" "),
  } as const;
}
