import { lookingForCardsRequestSchema, type LookingForCardsRequest } from "@magic-vault/shared";
import type { Context } from "hono";
import type { AppEnv } from "../middleware/auth";

export function readLookingForCardsRequest(c: Context<AppEnv>): LookingForCardsRequest {
  return lookingForCardsRequestSchema.parse({
    search: c.req.query("search") ?? "",
    gameKey: c.req.query("game") ?? null,
    sort: c.req.query("sort"),
    page: c.req.query("page"),
    pageSize: c.req.query("pageSize"),
  });
}
