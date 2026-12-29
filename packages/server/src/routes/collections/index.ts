import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { addCollectionRoute } from "./add";
import { addCollectionCardRoute } from "./cards-add";
import { addManualCollectionCardRoute } from "./cards-manual-add";
import { collectionCsvImportRoute } from "./cards-csv-import";
import { sortOnlyScanRoute } from "./cards-sort-only";
import { searchOwnedCardsRoute } from "./cards-search";
import { collectionCardBinsRoute } from "./cards-bins";
import { collectionCardCopyCountsRoute } from "./cards-copy-counts";
import { clearCollectionCardsRoute } from "./cards-clear";
import { deleteCollectionCardRoute } from "./cards-delete";
import { collectionCardLocationRoute } from "./cards-location";
import { collectionCardOriginRoute } from "./cards-origin";
import { collectionCardLanguagePrintingRoute } from "./cards-language-printing";
import { collectionCardActivityRoute } from "./cards-activity";
import { collectionCardDetailsRoute } from "./cards-details";
import { collectionCardDiagnosticsRoute } from "./cards-diagnostics";
import { collectionCardImageRoute } from "./cards-image";
import { editCollectionCardRoute } from "./cards-edit";
import { acceptReviewCollectionCardsRoute } from "./cards-accept-review";
import { autoCheckReviewCardsRoute } from "./cards-auto-check";
import { setCollectionCardTagsRoute } from "./cards-tags";
import { exportCollectionCardsRoute } from "./cards-export";
import { collectionCardIdsRoute } from "./cards-ids";
import { collectionCardCopiesRoute } from "./cards-copies";
import { listCollectionCardsRoute } from "./cards-list";
import { markCollectionCardsDownloadedRoute } from "./cards-mark-downloaded";
import { setCollectionCardsConditionRoute } from "./cards-set-condition";
import { setCollectionCardsFoilTypeRoute } from "./cards-set-foil";
import { collectionCardPositionRoute } from "./cards-position";
import { removeBulkCollectionCardsRoute } from "./cards-remove-bulk";
import { cardsMatchingRulesRoute } from "./cards-matching-rules";
import { moveCardsByRulesRoute } from "./cards-move-by-rules";
import { moveCollectionCardsToCollectionRoute } from "./cards-move-to-collection";
import { collectionCardsCountRoute } from "./cards-count";
import { collectionCardsScanTimelineRoute } from "./cards-scan-timeline";
import { collectionCardsSummaryRoute } from "./cards-summary";
import { checkCollectionNameRoute } from "./check-name";
import { debugErrorRoute } from "./debug-error";
import { deleteCollectionRoute } from "./delete";
import { editCollectionRoute } from "./edit";
import { listCollectionsRoute } from "./list";
import { locksRoute } from "./locks";
import { monitorLinkRoute } from "./monitor-link";
import { phoneCameraSignalRoute } from "./phone-camera-signal";
import { releaseScanLockRoute } from "./scan-lock-release";
import { setCollectionActiveRoute } from "./set-active";
import { setCompletionRoute } from "./set-completion";
import { addUnmatchedCardRoute } from "./unmatched-add";
import { clearUnmatchedCardsRoute } from "./unmatched-clear";
import { deleteUnmatchedCardRoute } from "./unmatched-delete";
import { identifyUnmatchedCardRoute } from "./unmatched-identify";
import { listUnmatchedCardsRoute } from "./unmatched-list";
import { retryUnmatchedCardsRoute } from "./unmatched-retry";

const router = new Hono<AppEnv>()
  .route("/", searchOwnedCardsRoute)
  .route("/", listCollectionsRoute)
  .route("/", locksRoute)
  .route("/", checkCollectionNameRoute)
  .route("/", addCollectionRoute)
  .route("/", editCollectionRoute)
  .route("/", setCollectionActiveRoute)
  .route("/", deleteCollectionRoute)
  .route("/", listCollectionCardsRoute)
  .route("/", collectionCardsSummaryRoute)
  .route("/", collectionCardsCountRoute)
  .route("/", collectionCardsScanTimelineRoute)
  .route("/", collectionCardIdsRoute)
  .route("/", collectionCardCopiesRoute)
  .route("/", exportCollectionCardsRoute)
  .route("/", collectionCardBinsRoute)
  .route("/", collectionCardCopyCountsRoute)
  .route("/", setCompletionRoute)
  .route("/", collectionCardPositionRoute)
  .route("/", addCollectionCardRoute)
  .route("/", addManualCollectionCardRoute)
  .route("/", collectionCsvImportRoute)
  .route("/", sortOnlyScanRoute)
  .route("/", collectionCardImageRoute)
  .route("/", collectionCardDiagnosticsRoute)
  .route("/", collectionCardLocationRoute)
  .route("/", collectionCardOriginRoute)
  .route("/", collectionCardLanguagePrintingRoute)
  .route("/", collectionCardActivityRoute)
  .route("/", collectionCardDetailsRoute)
  .route("/", editCollectionCardRoute)
  .route("/", acceptReviewCollectionCardsRoute)
  .route("/", autoCheckReviewCardsRoute)
  .route("/", setCollectionCardTagsRoute)
  .route("/", clearCollectionCardsRoute)
  .route("/", removeBulkCollectionCardsRoute)
  .route("/", moveCollectionCardsToCollectionRoute)
  .route("/", cardsMatchingRulesRoute)
  .route("/", moveCardsByRulesRoute)
  .route("/", markCollectionCardsDownloadedRoute)
  .route("/", setCollectionCardsConditionRoute)
  .route("/", setCollectionCardsFoilTypeRoute)
  .route("/", deleteCollectionCardRoute)
  .route("/", listUnmatchedCardsRoute)
  .route("/", addUnmatchedCardRoute)
  .route("/", clearUnmatchedCardsRoute)
  .route("/", deleteUnmatchedCardRoute)
  .route("/", identifyUnmatchedCardRoute)
  .route("/", retryUnmatchedCardsRoute)
  .route("/", releaseScanLockRoute)
  .route("/", debugErrorRoute)
  .route("/", phoneCameraSignalRoute)
  .route("/", monitorLinkRoute);

export { router as collectionsRouter };
