import type {
  BulkMoveRules,
  BulkJob,
  BulkJobKind,
  BulkJobOutcome,
  CardCondition,
  CardmarketCondition,
  CardTag,
  IntakePayoutMethod,
  OrgPricing,
  PlayingCard,
  SellPriceConfig,
} from "@magic-vault/shared";
import type { Transaction } from "../../db";
import type { AuditActor, AuditRecorder } from "./audit";
import type { CollectionMatchScope } from "./card-search";
import type { SandboxCopyItem } from "./sandbox-organizations";

export interface IntakeAcceptJobPlan {
  kind: "intakeAccept";
  lotId: number;
  payoutMethod: IntakePayoutMethod;
  marketTotal: number;
  cashOffer: number | null;
  creditOffer: number | null;
  paidTotal: number;
  currency: string;
  acquiredAt: string;
  destinationLocationId?: number | null;
  items: [collectionCardId: number, cost: number][];
}

export type IntakeAcceptLotPlan = BulkJobPlanSettings<IntakeAcceptJobPlan> & {
  items?: IntakeAcceptJobPlan["items"];
};

export interface IntakeTransferJobPlan {
  kind: "intakeTransfer";
  lotId: number;
  sourceCollectionId: number;
  sourceCollectionGuid: string;
  targetCollectionId: number;
  targetCollectionGuid: string;
  ownsCollection: boolean;
  deleteSource: boolean;
  changesOpenIntake?: boolean;
  items: number[];
}

export interface IntakeCancelJobPlan {
  kind: "intakeCancel";
  lotId: number;
  collectionId: number;
  collectionGuid: string;
  ownsCollection: boolean;
  items: number[];
}

export type CollectionCardsJobAction =
  | { action: "condition"; condition?: CardCondition; cardmarketCondition?: CardmarketCondition | null }
  | { action: "foil"; foilType: string | null; scope: CollectionMatchScope | null }
  | { action: "tags"; tags: CardTag[]; enabled: boolean }
  | { action: "move"; sourceCollectionId: number; targetCollectionId: number; targetCollectionGuid: string }
  | { action: "acceptReview"; confirmedCount: number }
  | { action: "remove" };

export type CollectionCardsJobPlan = {
  kind: "collectionCards";
  collectionGuid: string;
  items: string[];
} & CollectionCardsJobAction;

export interface CollectionToLocationJobPlan {
  kind: "collectionToLocation";
  collectionId: number;
  locationId: number;
  locationGuid: string;
  items: number[];
}

export interface CardsToLocationJobPlan {
  kind: "cardsToLocation";
  locationId: number;
  locationGuid: string;
  items: number[];
}

export interface CardsFromLocationJobPlan {
  kind: "cardsFromLocation";
  items: string[];
}

export interface MoveByRulesJobPlan extends BulkMoveRules {
  kind: "moveByRules";
  gameId: number;
  items: number[];
}

export interface CsvImportJobItem {
  quantity: number;
  card: PlayingCard;
  isFoil: boolean;
  foilType: string | null;
  condition: CardCondition;
  cardmarketCondition?: CardmarketCondition | null;
  language: string | null;
  cost: number | null;
}

export interface CsvImportJobPlan {
  kind: "csvImport";
  collectionId: number;
  collectionGuid: string;
  copyCount: number;
  currency: string;
  importedAt: string;
  items: CsvImportJobItem[];
}

export interface RepriceJobPlan {
  kind: "reprice";
  runId: string | null;
  isWholeOrg: boolean;
  keepScanIds: string[];
  pricing: OrgPricing;
  config: SellPriceConfig;
  pricedAt: string;
  items: number[];
}

export interface RepriceUndoJobPlan {
  kind: "repriceUndo";
  runId: string;
  items: number[];
}

export interface ScanPhotoZipJobPlan {
  kind: "scanPhotoZip";
  watermarksPhotos: boolean;
  items: number[];
}

export interface SandboxCopyJobPlan {
  kind: "sandboxCopy";
  sourceOrgId: string;
  sandboxOrgId: string;
  items: SandboxCopyItem[];
}

export interface SandboxDeleteJobPlan {
  kind: "sandboxDelete";
  sandboxOrgId: string;
  items: number[];
}

export type BulkJobPlan =
  | IntakeAcceptJobPlan
  | IntakeTransferJobPlan
  | IntakeCancelJobPlan
  | CollectionCardsJobPlan
  | CollectionToLocationJobPlan
  | CardsToLocationJobPlan
  | CardsFromLocationJobPlan
  | MoveByRulesJobPlan
  | CsvImportJobPlan
  | RepriceJobPlan
  | RepriceUndoJobPlan
  | ScanPhotoZipJobPlan
  | SandboxCopyJobPlan
  | SandboxDeleteJobPlan;

export interface BulkJobTotals {
  changedCount: number;
  valueBefore: number;
  valueAfter: number;
}

export type BulkJobPlanSettings<TPlan extends BulkJobPlan = BulkJobPlan> = TPlan extends unknown
  ? Omit<TPlan, "items">
  : never;

export interface BulkJobRow<TPlan extends BulkJobPlan = BulkJobPlan> {
  id: number;
  guid: string;
  orgId: string;
  kind: BulkJobKind;
  subjectGuid: string;
  subjectName: string;
  targetGuid: string | null;
  targetName: string | null;
  plan: BulkJobPlanSettings<TPlan>;
  actor: AuditActor;
  processedCount: number;
  totalCount: number;
  totals: BulkJobTotals | null;
  status: string;
  createdAt: Date;
}

export type BulkJobRowWithChunkItems = BulkJobRow & { chunkItems: unknown[] };

export type AfterBulkJobCommit = () => void;

export interface BulkJobChunk<TPlan extends BulkJobPlan> {
  job: BulkJobRow<TPlan>;
  items: TPlan["items"];
  startIndex: number;
  totals: BulkJobTotals;
}

export type PreparedBulkJobChunk<TPlan extends BulkJobPlan> = Omit<BulkJobChunk<TPlan>, "totals">;

export interface BulkJobHandler<TPlan extends BulkJobPlan> {
  chunkSize: number;
  chunkSizeByAction?: Partial<Record<CollectionCardsJobAction["action"], number>>;
  finishChangesNonCardData: boolean;
  leavesCardsUnchanged?: boolean;
  prepareChunk?: (chunk: PreparedBulkJobChunk<TPlan>) => Promise<void>;
  runChunk: (
    tx: Transaction,
    audit: AuditRecorder,
    chunk: BulkJobChunk<TPlan>,
  ) => Promise<AfterBulkJobCommit>;
  finish: (
    tx: Transaction,
    audit: AuditRecorder,
    job: BulkJobRow<TPlan>,
  ) => Promise<AfterBulkJobCommit>;
}

export interface BulkJobStepResult {
  orgId: string;
  job: BulkJob;
  starterUserId: string | null;
  outcome: BulkJobOutcome;
  changesNonCardData: boolean;
  leavesCardsUnchanged: boolean;
  afterCommit: AfterBulkJobCommit;
}

export interface NewBulkJob {
  orgId: string;
  subjectGuid: string;
  subjectName: string;
  targetGuid?: string | null;
  targetName?: string | null;
  plan: BulkJobPlan;
  actor: AuditActor;
}

export interface BulkJobSchedulerOptions {
  maxRunningOrgs: number;
  runStep: (jobId: number) => Promise<{ hasMoreSteps: boolean }>;
  onStepFailed: (jobId: number, error: unknown) => Promise<void>;
}

export interface BulkJobScheduler {
  enqueue: (orgId: string, jobId: number) => void;
  isQueued: (jobId: number) => boolean;
  whenIdle: () => Promise<void>;
}
