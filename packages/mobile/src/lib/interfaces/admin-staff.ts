import type {
  AdminUserSummary,
  AppSettingsFormValues,
  ContentReport,
  DataSections,
  GamesImportPlan,
} from "@magic-vault/shared";
import type { Control } from "react-hook-form";

export interface ContentReportCardProps {
  report: ContentReport;
  isResolving: boolean;
  onResolve: (report: ContentReport) => void;
}

export interface AdminUserListProps {
  users: AdminUserSummary[];
}

export interface DataSectionSettingsProps {
  control: Control<AppSettingsFormValues>;
  savedDataSections: DataSections;
  onRestoreDefaults: () => void;
}

export interface ShortLinkDomainSettingsProps {
  control: Control<AppSettingsFormValues>;
  shortLinkBaseUrls: string[];
  onRestoreDefaults: () => void;
}

export interface MatchConfidenceSettingsProps {
  control: Control<AppSettingsFormValues>;
  onRestoreDefaults: () => void;
}

export interface VisionWorkSettingsProps {
  control: Control<AppSettingsFormValues>;
  onRestoreDefaults: () => void;
}

export type GamesImportSelection =
  | { status: "cancelled" }
  | { status: "invalid" }
  | { status: "ready"; plan: GamesImportPlan };

export type AdminOrganizationFilter = "all" | "sandboxes";
