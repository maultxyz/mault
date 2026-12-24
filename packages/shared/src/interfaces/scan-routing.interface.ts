import type { SourceCard } from "./card.interface";
import type { CollectionCopyCounts } from "./scan-rule-fields.interface";
import type { PickListMatch } from "./pick-list.interface";
import type { ScanRouteReason } from "./scan-route-reason.interface";
import type { ScannedCard } from "./scanner.interface";
import type {
  BinConfig,
  BinRuleGroup,
  BinSet,
  FieldMeta,
} from "./sort-bins.interface";

export type ScanRoutingCard = SourceCard & { name: string };

export interface ScanRoutingBinContent {
  binNumber?: number | null;
  scannedAt: number;
  card: SourceCard;
}

export interface ScanRoutingContext {
  binSet: BinSet | null | undefined;
  configs: BinConfig[];
  fieldDefinitions: FieldMeta[];
  binContents: ScanRoutingBinContent[];
  countCardsInBin: (binNumber: number) => number;
  isBinFull: (binNumber: number) => boolean;
  binRoom: (binNumber: number) => number;
  createRuleId: () => string;
  startsStorageBatch?: (binNumber: number) => boolean;
  collectionCopies?: (card: SourceCard) => CollectionCopyCounts | null;
}

export interface AutoAssignTarget {
  binNumber: number;
  rules: BinRuleGroup;
}

export type ScanRoutingPauseReason =
  | "all-chaos-bins-full"
  | "all-packs-complete"
  | "bin-full";

export type ScanRoutingDecision =
  | {
      action: "pause";
      reason: ScanRoutingPauseReason;
      bin: BinConfig | undefined;
    }
  | {
      action: "route";
      bin: BinConfig | undefined;
      isLowMatch: boolean;
      routeReason: ScanRouteReason | null;
      pickListMatch: PickListMatch | null;
      autoAssignTarget: AutoAssignTarget | null;
    };

export type CardBinPlacement = Pick<
  ScannedCard,
  "binNumber" | "isBinEmptied" | "storageLocation" | "routeReason"
>;

export interface CorrectedScanBinTarget {
  bin: BinConfig | undefined;
  pickListName?: string;
  autoAssignTarget: AutoAssignTarget | null;
}
