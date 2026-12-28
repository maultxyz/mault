import type { BinConfig } from "@magic-vault/shared";
import type { ReactNode } from "react";

export interface AuditEntry {
  guid: string;
  createdAt: string;
  label?: string;
  body: ReactNode;
}

export interface BinSetAuditEntry {
  guid: string;
  binSetGuid: string;
  snapshot: BinConfig[];
  createdAt: string;
}

export interface AuditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  entries: AuditEntry[];
  isLoading: boolean;
  onRevert: (guid: string) => void;
  isReverting: boolean;
}
