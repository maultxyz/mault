import { SCAN_IMAGE_SIDE_QUERY_PARAM, parseScanImageSide } from "@magic-vault/shared";
import { Hono } from "hono";
import { authQuery } from "../../db";
import { brandedScanImageResponse } from "../../lib/branded-scan-image";
import {
  loadScanImage,
  loadScanImageSide,
  resolveBackScanImageUrl,
  resolveScanImageUrl,
} from "../../lib/scan-images";
import { resolveFoilMapImageUrl } from "../../lib/scan-foil-map";
import { watermarksScanImageDownloads } from "../../lib/scan-image-watermark";
import { isPlatformStaff, requireAuth, requireOrg, type AppEnv } from "../../middleware/auth";

export const collectionCardImageRoute = new Hono<AppEnv>().get(
  "/:guid/cards/:scanId/image",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const scanId = c.req.param("scanId");
    const result = await authQuery(c.get("jwtClaims"), async (tx) => {
      const existing = await tx.query.collectionCards.findFirst({
        where: (t, { eq, and }) => and(eq(t.guid, scanId), eq(t.orgId, orgId)),
        columns: {
          capturedImageDataUrl: true,
          capturedImageKey: true,
          capturedBackImageDataUrl: true,
          capturedBackImageKey: true,
          diagnostics: true,
        },
      });
      if (!existing) return { success: false, message: "Card not found." };
      return {
        success: true,
        data: {
          capturedImageUrl: await resolveScanImageUrl(existing),
          capturedBackImageUrl: await resolveBackScanImageUrl(existing),
          foilMapImageUrl: await resolveFoilMapImageUrl(existing),
        },
      };
    });
    return c.json(result);
  },
).get(
  "/:guid/cards/:scanId/image/raw",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const scanId = c.req.param("scanId");
    const existing = await authQuery(c.get("jwtClaims"), (tx) =>
      tx.query.collectionCards.findFirst({
        where: (t, { eq, and }) => and(eq(t.guid, scanId), eq(t.orgId, orgId)),
        columns: { capturedImageDataUrl: true, capturedImageKey: true },
      }),
    );
    const photo = existing ? await loadScanImage(existing) : null;
    if (!photo) return c.json({ success: false, message: "Scan photo not found." }, 404);
    return c.body(new Uint8Array(photo), 200, {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
    });
  },
).get(
  "/:guid/cards/:scanId/image/download",
  requireAuth,
  requireOrg,
  async (c) => {
    const orgId = c.get("orgId");
    const scanId = c.req.param("scanId");
    const side = parseScanImageSide(c.req.query(SCAN_IMAGE_SIDE_QUERY_PARAM));
    const isStaff = await isPlatformStaff(c.get("userId"));
    const { existing, watermarksDownload } = await authQuery(c.get("jwtClaims"), async (tx) => ({
      existing: await tx.query.collectionCards.findFirst({
        where: (t, { eq, and }) => and(eq(t.guid, scanId), eq(t.orgId, orgId)),
        columns: {
          capturedImageDataUrl: true,
          capturedImageKey: true,
          capturedBackImageDataUrl: true,
          capturedBackImageKey: true,
        },
      }),
      watermarksDownload: await watermarksScanImageDownloads(tx, orgId, isStaff),
    }));
    return brandedScanImageResponse(
      c,
      existing ? await loadScanImageSide(existing, side) : null,
      watermarksDownload,
    );
  },
);
