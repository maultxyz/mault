import type {
  AdminOrganizationSummary,
  AdminUserSummary,
  CustomShortLink,
  DataSections,
  DeletedItemType,
  FeatureFlagKey,
  FeatureFlagRollout,
  FeatureFlagRolloutChangedAt,
  PlatformDiscordChannelKey,
  PlatformDiscordGuildSummary,
  SyncState,
  SyncVectorizeOn,
} from "@magic-vault/shared";
import type { PlatformDiscordChannelsFormValues } from "@/schemas/platform-discord-channels.schema";
import type { PlatformDiscordLinkedRoleFormValues } from "@/schemas/platform-discord-linked-role.schema";
import type { PlatformStatsFormValues } from "@/schemas/platform-stats.schema";
import type { AppSettingsFormValues } from "@magic-vault/shared";
import type { FeatureFlagsFormValues } from "@/schemas/feature-flags.schema";
import type { UseFormReturn } from "react-hook-form";

export type DeletedItemTypeFilter = DeletedItemType | "all";

export type FeatureFlagRolloutFilter = FeatureFlagRollout | "all";

export type FeatureFlagView = "flags" | "removal";

export interface FeatureFlagRemovalReportProps {
  savedRolloutOf: (key: FeatureFlagKey) => FeatureFlagRollout;
  rolloutChangedAt: FeatureFlagRolloutChangedAt;
  now: number;
}

export interface AdminCard {
  id: number;
  cardId: string;
  gameKey: string;
  lang: string;
  name: string;
  setCode: string;
  updatedAt: string;
}

export interface AdminCardsPage {
  cards: AdminCard[];
  total: number;
  page: number;
  limit: number;
}

export interface SyncSourceInfo {
  gameKey: string;
  label: string;
  languages: string[];
}

export interface CardGameCount {
  gameKey: string;
  count: number;
}

export interface PlanLimitInputProps {
  id: string;
  label: string;
  value: number | null;
  fallback: number;
  invalid: boolean;
  onChange: (value: number | null) => void;
}

export interface BrowserSyncPace {
  vectorized: number;
  embeddingCount: number;
}

export interface StartSyncInput {
  gameKey: string;
  lang: string;
  forceResync?: boolean;
  concurrency?: number;
  vectorizeOn?: SyncVectorizeOn;
}

export interface CardSyncContextValue {
  syncState: SyncState;
  sources: SyncSourceInfo[];
  isRunning: boolean;
  total: number;
  done: number;
  progress: number;
  elapsedMs: number;
  etaMs: number | null;
  cardsPerMinute: number | null;
  embeddingCount: number;
  start: (
    gameKey: string,
    lang: string,
    forceResync?: boolean,
    concurrency?: number,
    vectorizeOn?: SyncVectorizeOn,
  ) => void;
  isStarting: boolean;
  addToQueue: (
    gameKey: string,
    lang: string,
    forceResync?: boolean,
    concurrency?: number,
    vectorizeOn?: SyncVectorizeOn,
  ) => void;
  isQueueing: boolean;
  removeFromQueue: (id: string) => void;
  cancel: () => void;
  isCancelling: boolean;
}

export interface ActiveScanSessionsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type AdminOrganizationFilter = "all" | "sandboxes";

export interface SandboxOrganizationDialogProps {
  organization: AdminOrganizationSummary | null;
  onClose: () => void;
}

export interface ImpersonationStartDialogProps {
  target: AdminUserSummary | null;
  organizationId: string | null;
  onClose: () => void;
}

export interface ImpersonationAuditDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface PlatformDiscordChannelFieldsProps {
  form: UseFormReturn<PlatformDiscordChannelsFormValues>;
  channelKey: PlatformDiscordChannelKey;
  guilds: PlatformDiscordGuildSummary[];
  botReachable: boolean;
}

export interface PlatformDiscordLinkedRoleFieldsProps {
  form: UseFormReturn<PlatformDiscordLinkedRoleFormValues>;
  guilds: PlatformDiscordGuildSummary[];
  botReachable: boolean;
}

export interface PlatformStatsFieldsProps {
  form: UseFormReturn<PlatformStatsFormValues>;
}

export interface AdminScriptCommandProps {
  command: string;
  description: string;
}

export interface DiscordGuildSelectProps {
  id?: string;
  value: string | null;
  guilds: PlatformDiscordGuildSummary[];
  emptyLabel: string;
  disabled?: boolean;
  onChange: (guildId: string | null) => void;
}

export interface SyncWorkerScope {
  onmessage: ((event: MessageEvent) => void) | null;
  postMessage(message: unknown): void;
}

export interface ReadyMessage {
  type: "ready";
}

export interface InitErrorMessage {
  type: "init-error";
  message: string;
}

export interface EmbeddingMessage {
  type: "embedding";
  id: number;
  embedding: number[];
}

export interface ErrorMessage {
  type: "error";
  id: number;
  message: string;
}

export type WorkerMessage =
  | ReadyMessage
  | InitErrorMessage
  | EmbeddingMessage
  | ErrorMessage;

export interface PendingEmbed {
  resolve: (embedding: number[]) => void;
  reject: (err: Error) => void;
}

export interface PendingSyncWorker {
  resolve: (worker: SyncEmbedWorker) => void;
  reject: (error: Error) => void;
}

export interface SyncEmbedWorker {
  embed: (pixels: ArrayBuffer) => Promise<number[]>;
}

export interface SyncWorkerRequest {
  type?: string;
  id?: number;
  buffer?: ArrayBuffer;
  pixels?: ArrayBuffer;
}

export interface DeletedItemsRequest {
  page: number;
  search: string;
  orgId: string;
  type: DeletedItemType | null;
}

export interface DeletedItemsListProps {
  orgId: string;
}

export interface AdminOrganizationDrawerProps {
  organization: AdminOrganizationSummary | null;
  onClose: () => void;
}

export interface ServerCacheKeysDialogProps {
  cacheName: string | null;
  onOpenChange: (open: boolean) => void;
}

export interface CustomShortLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortLinkBaseUrl: string;
  link: CustomShortLink | null;
  onSaved: () => Promise<unknown>;
}

export interface ShortLinkDomainDefaultsFieldsProps {
  form: UseFormReturn<AppSettingsFormValues>;
  shortLinkBaseUrls: string[];
  onRestoreDefaults: () => void;
}

export interface MatchConfidenceFieldProps {
  form: UseFormReturn<AppSettingsFormValues>;
  onRestoreDefaults: () => void;
}

export interface VisionWorkLocationFieldsProps {
  form: UseFormReturn<AppSettingsFormValues>;
  onRestoreDefaults: () => void;
}

export interface DataSectionSwitchesProps {
  form: UseFormReturn<AppSettingsFormValues>;
  savedDataSections: DataSections | null;
  onRestoreDefaults: () => void;
}

export interface FeatureFlagsTableProps {
  flagKeys: FeatureFlagKey[];
  form: UseFormReturn<FeatureFlagsFormValues>;
  rolloutChangedAt: FeatureFlagRolloutChangedAt;
  now: number;
  canEdit: boolean;
}

export interface FeatureFlagTableRowProps extends Omit<FeatureFlagsTableProps, "flagKeys"> {
  flagKey: FeatureFlagKey;
}
