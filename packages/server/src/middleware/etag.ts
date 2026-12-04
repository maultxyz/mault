import { etag } from "hono/etag";
import { createMiddleware } from "hono/factory";
import { REVALIDATED_PRIVATE_CACHE_CONTROL } from "../lib/constants/http-caching";
import type { AppEnv } from "./auth";

const weakEtag = etag({ weak: true });

export const revalidateWithEtag = createMiddleware<AppEnv>(async (c, next) => {
  await weakEtag(c, async () => {
    await next();
    if (c.res.ok && !c.res.headers.has("Cache-Control")) {
      c.res.headers.set("Cache-Control", REVALIDATED_PRIVATE_CACHE_CONTROL);
    }
  });
});
