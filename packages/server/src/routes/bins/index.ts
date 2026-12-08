import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { addBinSetRoute } from "./add";
import { checkBinSetNameRoute } from "./check-name";
import { copyBinSetRoute } from "./copy";
import { deleteBinSetRoute } from "./delete";
import { deleteBinRoute } from "./delete-bin";
import { editBinSetRoute } from "./edit";
import { editBinRoute } from "./edit-bin";
import { emptyAllBinsRoute } from "./empty-all-bins";
import { emptyBinRoute } from "./empty-bin";
import { binSetHistoryRoute } from "./history";
import { listBinSetsRoute } from "./list";
import { resetAutoAssignRoute } from "./reset-auto-assign";
import { revertBinSetRoute } from "./revert";
import { setBinSetActiveRoute } from "./set-active";
import { setAutoAssignRoute } from "./set-auto-assign";
import { setAlphabetRoute } from "./set-alphabet";
import { setOrderSortRoute } from "./set-order-sort";
import { pickListFoundRoute } from "./pick-list-found";
import { setChaosRoute } from "./set-chaos";
import { setRepackRoute } from "./set-repack";
import { setScanOnlyRoute } from "./set-scan-only";
import { setSkipSavingRoute } from "./set-skip-saving";
import { setMatchGamesRoute } from "./set-match-games";
import { setResortModeRoute } from "./set-resort-mode";
import { setFillLocationsRoute } from "./set-fill-locations";

const router = new Hono<AppEnv>()
  .route("/", checkBinSetNameRoute)
  .route("/", listBinSetsRoute)
  .route("/", setBinSetActiveRoute)
  .route("/", addBinSetRoute)
  .route("/", copyBinSetRoute)
  .route("/", editBinRoute)
  .route("/", emptyAllBinsRoute)
  .route("/", emptyBinRoute)
  .route("/", deleteBinRoute)
  .route("/", editBinSetRoute)
  .route("/", setAutoAssignRoute)
  .route("/", resetAutoAssignRoute)
  .route("/", setScanOnlyRoute)
  .route("/", setRepackRoute)
  .route("/", setAlphabetRoute)
  .route("/", setOrderSortRoute)
  .route("/", setChaosRoute)
  .route("/", setSkipSavingRoute)
  .route("/", setMatchGamesRoute)
  .route("/", setResortModeRoute)
  .route("/", setFillLocationsRoute)
  .route("/", pickListFoundRoute)
  .route("/", deleteBinSetRoute)
  .route("/", binSetHistoryRoute)
  .route("/", revertBinSetRoute);

export { router as sortBinsRouter };
