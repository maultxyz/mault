import {
  SHORT_LINK_CODE_PATTERN,
  type PublicShareLinkTarget,
  type ShortLinkTarget,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { SHORT_LINK_NOT_FOUND_MESSAGE } from "../../lib/constants/short-links";
import { rejectWhenShareLinkRateLimited } from "../../lib/share-link-rate-limit";
import { findPublicShareLinkTarget } from "../../lib/share-links";
import { resolveShortLinkPath } from "../../lib/short-links";
import { UUID_PATTERN } from "../../lib/constants/validation";
import type { AppEnv } from "../../middleware/auth";

export const publicShortLinkRoute = new Hono<AppEnv>()
  .get("/short-link", async (c) => {
    c.header("Cache-Control", "no-store");
    const shortCode = c.req.query("code") ?? "";
    const path = SHORT_LINK_CODE_PATTERN.test(shortCode)
      ? await resolveShortLinkPath(shortCode)
      : null;
    if (!path) return c.json({ success: false, message: SHORT_LINK_NOT_FOUND_MESSAGE }, 404);
    return c.json({ success: true, data: { path } satisfies ShortLinkTarget });
  })
  .get("/share-link", async (c) => {
    c.header("Cache-Control", "no-store");
    const linkGuid = (c.req.query("guid") ?? "").toLowerCase();
    if (!UUID_PATTERN.test(linkGuid)) {
      return c.json({ success: false, message: SHORT_LINK_NOT_FOUND_MESSAGE }, 404);
    }
    const rejection = rejectWhenShareLinkRateLimited(c, `public-share-link:${linkGuid}`);
    if (rejection) return rejection;
    const target = await findPublicShareLinkTarget(linkGuid);
    if (!target) return c.json({ success: false, message: SHORT_LINK_NOT_FOUND_MESSAGE }, 404);
    return c.json({ success: true, data: target satisfies PublicShareLinkTarget });
  });
