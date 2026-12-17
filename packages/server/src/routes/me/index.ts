import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { meAccountDeletionRoute } from "./account-deletion";
import { meDiscordRoute } from "./discord";
import { meOrganizationsRoute } from "./organizations";
import { mePushDevicesRoute } from "./push-devices";
import { meSessionRoute } from "./session";
import { meStatusMessagesRoute } from "./status-messages";

const router = new Hono<AppEnv>()
  .route("/", meSessionRoute)
  .route("/", meOrganizationsRoute)
  .route("/", meDiscordRoute)
  .route("/", meStatusMessagesRoute)
  .route("/", mePushDevicesRoute)
  .route("/", meAccountDeletionRoute);

export { router as meRouter };
