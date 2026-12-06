import { isCardLanguage, type PlayingCard } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { hasLanguagePrinting } from "../../lib/card-search/language-printing";
import { resolveGameKeyAndLang } from "../../lib/card-search/resolve";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { isUuid } from "./cards-query";

export const collectionCardLanguagePrintingRoute = new Hono<AppEnv>().get(
  "/:guid/cards/:scanId/language-printings/:language",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const jwtClaims = c.get("jwtClaims");
    const { guid, scanId, language } = c.req.param();
    if (!isCardLanguage(language)) {
      return c.json({ success: false, message: "Invalid language." }, 400);
    }
    if (!isUuid(scanId)) return c.json({ success: false, message: "Card not found." });
    const scope = await resolveGameKeyAndLang(jwtClaims, guid);
    const isAvailable = await authQuery(jwtClaims, async (tx) => {
      const existing = await tx.query.collectionCards.findFirst({
        where: (t, { eq, and }) => and(eq(t.guid, scanId), eq(t.orgId, orgId)),
        columns: { card: true },
      });
      if (!existing) return null;
      const savedCard = existing.card as Pick<PlayingCard, "id" | "lang">;
      const cardLang = savedCard.lang ?? scope?.lang ?? "en";
      return hasLanguagePrinting(
        tx,
        scope?.gameKey ?? "",
        savedCard.id,
        cardLang,
        language,
      );
    });
    if (isAvailable === null) {
      return c.json({ success: false, message: "Card not found." });
    }
    return c.json({ success: true, data: { isAvailable } });
  },
);
