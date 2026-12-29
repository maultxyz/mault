import { registerMapCache } from "./cache-registry";
import { createSharedLoads } from "./shared-loads";
import { DISPLAY_NAME_CACHE_TTL_MS } from "./constants/auth";

const cache = new Map<string, { name: string; expiresAt: number }>();
registerMapCache("auth.displayNames", cache);
const loadNameOnce = createSharedLoads<string>();

export async function cachedDisplayName(
  userId: string,
  load: (userId: string) => Promise<string>,
): Promise<string> {
  const cached = cache.get(userId);
  if (cached && cached.expiresAt > Date.now()) return cached.name;
  return loadNameOnce(userId, async () => {
    const name = await load(userId);
    cache.set(userId, { name, expiresAt: Date.now() + DISPLAY_NAME_CACHE_TTL_MS });
    return name;
  });
}
