import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { imageProxyRoute } from "./image-proxy";
import { netdeckImageRoute } from "./netdeck-image";
import { deckLinkImportRoute } from "./deck-link";
import { scanPileExportRoute } from "./scan-pile-export";
import { searchByImageRoute } from "./search-by-image";
import { searchByTextRoute } from "./search-by-text";
import { printingScoreRoute } from "./printing-score";
import { searchByVectorRoute } from "./search-by-vector";
import { searchCardByIdRoute } from "./search-by-id";
import { cardPrintingsRoute } from "./printings";
import { cardPriceHistoryRoute } from "./price-history";
import { searchCardRoute } from "./search";
import { setPrintingsRoute } from "./set-printings";
import { cardSetsRoute } from "./sets";
import { sampleCardRoute } from "./sample";
import { randomSampleCardsRoute } from "./random-sample";

const router = new Hono<AppEnv>()
  .route("/", searchByImageRoute)
  .route("/", searchByVectorRoute)
  .route("/", printingScoreRoute)
  .route("/", searchByTextRoute)
  .route("/", cardSetsRoute)
  .route("/", setPrintingsRoute)
  .route("/", sampleCardRoute)
  .route("/", randomSampleCardsRoute)
  .route("/", searchCardRoute)
  .route("/", searchCardByIdRoute)
  .route("/", cardPrintingsRoute)
  .route("/", cardPriceHistoryRoute)
  .route("/", imageProxyRoute)
  .route("/", netdeckImageRoute)
  .route("/", deckLinkImportRoute)
  .route("/", scanPileExportRoute);

export { router as cardRouter };
