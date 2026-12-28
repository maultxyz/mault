import { appSessionSchema } from "@magic-vault/shared";
import { Hono } from "hono";
import { authProvider } from "../../auth";
import { APP_SESSION_INVALID_MESSAGE } from "../../lib/constants/auth";
import {
  rejectAccountChangesWhileImpersonating,
  requireAuth,
  type AppEnv,
} from "../../middleware/auth";

export const meSessionRoute = new Hono<AppEnv>()
  .post("/app-session", requireAuth, rejectAccountChangesWhileImpersonating, async (c) => {
    const parsed = appSessionSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) {
      return c.json({ success: false, message: APP_SESSION_INVALID_MESSAGE }, 400);
    }
    await authProvider.keepAppSessionSignedIn(c.get("userId"), parsed.data.sessionToken);
    return c.json({ success: true });
  })
  .get("/", requireAuth, async (c) => {
  const userId = c.get("userId");
  const contact = await authProvider.getUserContact(userId);
  return c.json({
    success: true,
    data: {
      id: userId,
      name: contact.name,
      email: contact.email,
      role: c.get("userRole"),
    },
  });
});
