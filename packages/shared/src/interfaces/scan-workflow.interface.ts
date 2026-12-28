import type { ScanTiming } from "../scan-timing";
import type { PlayingCardWithDistance } from "./card.interface";
import type { ScannerControlCommand } from "./scanner-control-code.interface";

export type ScanWorkflowResult =
  | "control"
  | "removal"
  | "duplicate"
  | "matched"
  | "unmatched"
  | "stopped";

export type ScanSecondAttemptReason = "unidentified" | "ambiguous";

export type ScanSecondAttemptChoice = "tryAgain" | "sortAnyway" | "stopped";

export interface ScanSecondAttemptSettings {
  pauseOnUnidentifiedScans: boolean;
  pauseOnAmbiguousScans: boolean;
}

export interface ScanSecondAttemptAdapter<Outcome>
  extends ScanSecondAttemptSettings {
  isAmbiguous(outcome: Outcome): boolean;
  hold(
    outcome: Outcome,
    reason: ScanSecondAttemptReason,
  ): Promise<ScanSecondAttemptChoice>;
}

export interface ScanWorkflowAdapter<Frame, Outcome> {
  timing?: ScanTiming;
  controlStage: "before-identify" | "during-identify" | "after-miss";
  capture(): Promise<Frame>;
  readControl(frame: Frame): Promise<string | null> | string | null;
  applyControl(command: ScannerControlCommand | null): Promise<void> | void;
  applyOtherCode?(text: string): Promise<boolean> | boolean;
  identify(
    frame: Frame,
    offerEarlyRoute: (provisional: Outcome) => void,
  ): Promise<Outcome>;
  routeEarly?(provisional: Outcome): boolean;
  secondAttempt?: ScanSecondAttemptAdapter<Outcome>;
  card(outcome: Outcome): PlayingCardWithDistance | null;
  isRemoval(): boolean;
  remove(outcome: Outcome): Promise<void> | void;
  isDuplicate(card: PlayingCardWithDistance): boolean;
  duplicate(outcome: Outcome): Promise<void> | void;
  refineFoil?(outcome: Outcome): Promise<Outcome>;
  matched(outcome: Outcome): Promise<void> | void;
  unmatched(outcome: Outcome): Promise<void> | void;
  checkpoint?(): Promise<boolean>;
}

export interface ScanDispositionAdapter<
  Plan extends { action: "pause" | "route" },
> {
  timing?: ScanTiming;
  revision?(): unknown;
  prepare(): Plan;
  hold(plan: Plan): Promise<boolean>;
  assign(plan: Plan): Promise<void> | void;
  pick(plan: Plan): Promise<void> | void;
  route(plan: Plan): Promise<void> | void;
  persist(plan: Plan): Promise<void> | void;
  complete(plan: Plan): Promise<void> | void;
  checkpoint?(): Promise<boolean>;
}

export interface MatchedScanRecordInput {
  scanId: string;
  scannedAt: number;
  card: PlayingCardWithDistance;
  binNumber?: number;
  capturedImageUrl?: string;
  capturedBackImageUrl?: string;
  stamp?: string;
  alternativeMatches?: PlayingCardWithDistance[];
  foilType: string | null;
  condition?: import("./card-condition.interface").CardCondition;
  cardmarketCondition?: import("./card-condition.interface").CardmarketCondition;
  lowConfidenceMatch?: boolean;
  routeReason?: import("./scan-route-reason.interface").ScanRouteReason;
  vectorizedOn?: import("./scanner.interface").ScanVectorizeSource;
  diagnostics?: import("./scanner.interface").MatchedScanDiagnostics;
}
