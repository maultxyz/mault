import { SOUND_CLIPS_PER_ORG_LIMIT } from "@magic-vault/shared";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { randomUUID } from "node:crypto";
import { authQuery } from "../../db";
import { soundClips } from "../../db/schema";
import { deleteObjects } from "../../lib/object-storage";
import { storeSoundClip } from "../../lib/sound-clips";
import { requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";
import { parseSoundClipUpload, parseWaveform, toSoundClip } from "./shared";
import { orgHasFeature } from "../../lib/plan-config";
import { CUSTOM_SOUNDS_UPGRADE_MESSAGE } from "../../lib/constants/plan-access";
import {
  MONTHLY_CREATION_WINDOW,
  SOUND_CLIP_CREATIONS_PER_30_DAYS,
} from "../../lib/constants/org-creation-limits";
import { orgCreationLimitMessage } from "../../lib/org-creation-limits";

export const uploadSoundClipRoute = new Hono<AppEnv>().post(
  "/clips",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const body = await c.req.parseBody();
    const upload = parseSoundClipUpload(body);
    if (!upload.success) {
      return c.json({ success: false, message: upload.message });
    }
    const { file, contentType, name } = upload;

    const allowed = await authQuery(c.get("jwtClaims"), (tx) =>
      orgHasFeature(tx, orgId, "customSounds"),
    );
    if (!allowed) {
      return c.json({
        success: false,
        message: CUSTOM_SOUNDS_UPGRADE_MESSAGE,
        upgradeRequired: true,
      });
    }

    try {
      const guid = randomUUID();
      const stored = await storeSoundClip(
        orgId,
        guid,
        Buffer.from(await file.arrayBuffer()),
        contentType,
      );
      try {
        const saved = await authQuery(c.get("jwtClaims"), async (tx) => {
          const limitMessage = await orgCreationLimitMessage(tx, {
            table: soundClips,
            orgIdColumn: soundClips.orgId,
            createdAtColumn: soundClips.createdAt,
            liveRowCondition: sql`${soundClips.isDeleted} = false`,
            lockName: "sound-clips",
            orgId,
            maxLiveRows: SOUND_CLIPS_PER_ORG_LIMIT,
            maxRowsCreatedPerWindow: SOUND_CLIP_CREATIONS_PER_30_DAYS,
            creationWindow: MONTHLY_CREATION_WINDOW,
            pluralEntityName: "sound clips",
          });
          if (limitMessage) return { limitMessage };
          const [row] = await tx
            .insert(soundClips)
            .values({
              guid,
              name,
              contentType,
              sizeBytes: file.size,
              storageKey: stored.key,
              dataUrl: stored.dataUrl,
              waveform: parseWaveform(body["waveform"]),
              orgId,
            })
            .returning();
          return { row };
        });
        if ("limitMessage" in saved) {
          deleteObjects([stored.key]);
          return c.json({ success: false, message: saved.limitMessage });
        }
        return c.json({ success: true, data: await toSoundClip(saved.row) });
      } catch (err) {
        deleteObjects([stored.key]);
        throw err;
      }
    } catch (err) {
      console.error(err);
      return c.json(
        { success: false, message: "Couldn't save the sound clip." },
        500,
      );
    }
  },
);
