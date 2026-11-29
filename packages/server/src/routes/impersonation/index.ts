import { Hono } from "hono";
import type { AppEnv } from "../../middleware/auth";
import { impersonationAuditRoute } from "./audit";
import { searchUsersRoute } from "./search-users";
import { organizationsRoute } from "./organizations";
import { startImpersonationRoute } from "./start";
import { stopImpersonationRoute } from "./stop";

const router = new Hono<AppEnv>()
  .route("/", searchUsersRoute)
  .route("/", organizationsRoute)
  .route("/", stopImpersonationRoute)
  .route("/", startImpersonationRoute)
  .route("/", impersonationAuditRoute);

export const impersonationRouter = router;
