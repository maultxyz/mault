import {
  ALPHABET_IGNORED_WORDS_MAX,
  normalizeAlphabetIgnoredWords,
  normalizeAlphabetPrefix,
} from "@magic-vault/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { auditedQuery } from "../../lib/audit/audited-query";
import { binSets } from "../../db/schema";
import {
  isPlatformStaff,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../../middleware/auth";
import { markBinsEmptied } from "../../lib/bin-emptying";
import { isFeatureEnabled } from "../../lib/feature-flags";
import { loadSets } from "./shared";

function isIgnoredWordList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= ALPHABET_IGNORED_WORDS_MAX &&
    value.every((word) => typeof word === "string")
  );
}

export const setAlphabetRoute = new Hono<AppEnv>().put(
  "/:guid/alphabet",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const guid = c.req.param("guid");
    const body = await c.req.json<{
      isAlphabetMode: boolean;
      alphabetPass: number;
      alphabetPrefix?: string;
      alphabetIgnoredWords?: unknown;
    }>();
    const { isAlphabetMode, alphabetPass } = body;
    if (!Number.isInteger(alphabetPass) || alphabetPass < 0) {
      return c.json({ success: false, message: "Invalid pass." }, 400);
    }
    if (
      body.alphabetPrefix !== undefined &&
      typeof body.alphabetPrefix !== "string"
    ) {
      return c.json({ success: false, message: "Invalid prefix." }, 400);
    }
    if (
      body.alphabetIgnoredWords !== undefined &&
      !isIgnoredWordList(body.alphabetIgnoredWords)
    ) {
      return c.json({ success: false, message: "Invalid ignored words." }, 400);
    }
    const requestedIgnoredWords =
      body.alphabetIgnoredWords !== undefined &&
      isFeatureEnabled("alphabetIgnoredWords", {
        orgId,
        isStaff: await isPlatformStaff(c.get("userId")),
      })
        ? normalizeAlphabetIgnoredWords(body.alphabetIgnoredWords)
        : undefined;
    const result = await auditedQuery(c, async (tx, audit) => {
      const target = await tx.query.binSets.findFirst({
        where: (t, { eq, and }) =>
          and(eq(t.guid, guid), eq(t.orgId, orgId), eq(t.isDeleted, false)),
        columns: {
          id: true,
          isAlphabetMode: true,
          alphabetPass: true,
          alphabetPrefix: true,
          alphabetIgnoredWords: true,
        },
        with: {
          bins: {
            where: (bin, { eq }) => eq(bin.isDeleted, false),
            columns: { binNumber: true },
          },
        },
      });
      if (!target) return { message: "Set not found.", success: false };

      const alphabetPrefix =
        body.alphabetPrefix === undefined
          ? target.alphabetPrefix
          : normalizeAlphabetPrefix(body.alphabetPrefix);
      const alphabetIgnoredWords =
        requestedIgnoredWords ?? target.alphabetIgnoredWords;
      const startsPass =
        isAlphabetMode &&
        (!target.isAlphabetMode ||
          alphabetPass !== target.alphabetPass ||
          alphabetPrefix !== target.alphabetPrefix ||
          alphabetIgnoredWords.join("\n") !==
            target.alphabetIgnoredWords.join("\n"));
      if (startsPass) {
        await markBinsEmptied(
          tx,
          audit,
          orgId,
          target.bins.map((bin) => bin.binNumber),
        );
      }

      await tx
        .update(binSets)
        .set({
          isAlphabetMode,
          alphabetPass,
          alphabetPrefix,
          alphabetIgnoredWords,
          updatedAt: new Date(),
        })
        .where(eq(binSets.id, target.id));
      return loadSets(tx, orgId);
    });
    return c.json(result);
  },
);
