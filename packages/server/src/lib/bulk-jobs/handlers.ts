import type { BulkJobKind } from "@magic-vault/shared";
import { collectionCardsJobHandler } from "../collection-card-bulk-actions";
import { intakeAcceptJobHandler } from "../intake-accept";
import { intakeCancelJobHandler, intakeTransferJobHandler } from "../intake-bulk-jobs";
import type { BulkJobHandler, BulkJobPlan } from "../interfaces/bulk-jobs";
import {
  cardsToLocationJobHandler,
  collectionToLocationJobHandler,
} from "../storage-location-bulk-jobs";

export const BULK_JOB_HANDLERS: {
  [TKind in BulkJobKind]: BulkJobHandler<Extract<BulkJobPlan, { kind: TKind }>>;
} = {
  intakeAccept: intakeAcceptJobHandler,
  intakeTransfer: intakeTransferJobHandler,
  intakeCancel: intakeCancelJobHandler,
  collectionCards: collectionCardsJobHandler,
  collectionToLocation: collectionToLocationJobHandler,
  cardsToLocation: cardsToLocationJobHandler,
};
