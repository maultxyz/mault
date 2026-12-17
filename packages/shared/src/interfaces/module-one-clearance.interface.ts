import type { SerialReply } from "./serial-session.interface";

export interface FeedNextCardAfterRoutedCardOptions<TFeedResult> {
  readSensors: () => Promise<SerialReply | null>;
  feedOnce: () => Promise<TFeedResult>;
  feedOnceRequiringEmptyModuleOne?: () => Promise<TFeedResult>;
  replyOf: (result: TFeedResult) => SerialReply | null;
  retryCount: number;
  isStopRequested?: () => boolean;
}

export type FeedNextCardAfterRoutedCardOutcome<TFeedResult> =
  | { kind: "stuckInModuleOne" }
  | { kind: "fed"; result: TFeedResult };
