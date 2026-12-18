import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { binHeightsRouter } from "../bin-heights";
import { binRoutesRouter } from "../bin-routes";
import { feederRouter } from "../feeder";
import { moduleConfigsRouter } from "../module-configs";
import { createDeviceRoute } from "./create";
import { deleteDeviceRoute } from "./delete";
import { editDeviceRoute } from "./edit";
import { foilGlintCalibrationCardsRouter } from "./foil-glint-calibration-cards";
import { getDeviceRoute } from "./get";
import { acquireDeviceLeaseRoute, releaseDeviceLeaseRoute } from "./lease";
import { listDevicesRoute } from "./list";
import { resolveDeviceRoute } from "./resolve";
import {
  createSorterLinkRoute,
  deleteSorterLinkRoute,
  listSorterLinksRoute,
} from "./sorter-link";

const router = new Hono<AppEnv>()
  .route("/", listDevicesRoute)
  .route("/", createDeviceRoute)
  .route("/", resolveDeviceRoute)
  .route("/", acquireDeviceLeaseRoute)
  .route("/", releaseDeviceLeaseRoute)
  .route("/", listSorterLinksRoute)
  .route("/", createSorterLinkRoute)
  .route("/", deleteSorterLinkRoute)
  .route("/", getDeviceRoute)
  .route("/", editDeviceRoute)
  .route("/", deleteDeviceRoute)
  .route("/:guid/modules", moduleConfigsRouter)
  .route("/:guid/bin-routes", binRoutesRouter)
  .route("/:guid/bin-heights", binHeightsRouter)
  .route("/:guid/feeder", feederRouter)
  .route(
    "/:guid/foil-glint-calibration-cards",
    foilGlintCalibrationCardsRouter,
  );

export { router as devicesRouter };
