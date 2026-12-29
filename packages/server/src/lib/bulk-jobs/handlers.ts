import type { BulkJobKind } from "@magic-vault/shared";
import { collectionCardsJobHandler } from "../collection-card-bulk-actions";
import { intakeAcceptJobHandler } from "../intake-accept";
import { intakeCancelJobHandler, intakeTransferJobHandler } from "../intake-bulk-jobs";
import { csvImportJobHandler } from "../collection-csv-import-job";
import { repriceJobHandler, repriceUndoJobHandler } from "../reprice-jobs";
import { moveByRulesJobHandler } from "../move-by-rules";
import { scanPhotoZipJobHandler } from "../scan-photo-zips";
import { sandboxCopyJobHandler } from "../sandbox-organizations/copy-job";
import { sandboxDeleteJobHandler } from "../sandbox-organizations/delete-job";
import type { BulkJobHandler, BulkJobPlan } from "../interfaces/bulk-jobs";
import {
  cardsFromLocationJobHandler,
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
  cardsFromLocation: cardsFromLocationJobHandler,
  moveByRules: moveByRulesJobHandler,
  csvImport: csvImportJobHandler,
  reprice: repriceJobHandler,
  repriceUndo: repriceUndoJobHandler,
  scanPhotoZip: scanPhotoZipJobHandler,
  sandboxCopy: sandboxCopyJobHandler,
  sandboxDelete: sandboxDeleteJobHandler,
};
