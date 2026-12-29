import {
  APP_BOOTSTRAP_DEVICE_RESOURCES,
  APP_BOOTSTRAP_RESOURCE_PATHS,
  APP_BOOTSTRAP_USABLE_FOR_MS,
} from "./constants/app-bootstrap.constant";
import type { AppBootstrap, AppBootstrapReaderOptions } from "./interfaces/app-bootstrap.interface";
import { isRetryableRequestError } from "./retry-policy";

const DEVICE_RESOURCE_PATTERN = new RegExp(`^/devices/[^/]+/(${APP_BOOTSTRAP_DEVICE_RESOURCES.join("|")})$`);

export function createAppBootstrapReader({ loadBootstrap, now = Date.now }: AppBootstrapReaderOptions) {
  let current: {
    sessionKey: string;
    startedAt: number;
    bootstrap: Promise<AppBootstrap | null>;
    readPaths: Set<string>;
  } | null = null;

  return async function readThroughAppBootstrap<T>(
    { path, orgId, sessionKey }: { path: string; orgId: string; sessionKey: string },
    loadAlone: () => Promise<T>,
  ): Promise<T> {
    const isShellResource = APP_BOOTSTRAP_RESOURCE_PATHS.has(path);
    if (!isShellResource && !DEVICE_RESOURCE_PATTERN.test(path)) return loadAlone();
    if (current?.sessionKey !== sessionKey) {
      if (!isShellResource) return loadAlone();
      current = { sessionKey, startedAt: now(), bootstrap: loadBootstrap(), readPaths: new Set() };
    }
    const { startedAt, bootstrap, readPaths } = current;
    if (readPaths.has(path) || now() - startedAt > APP_BOOTSTRAP_USABLE_FOR_MS) return loadAlone();
    readPaths.add(path);
    const loaded = await bootstrap.catch((error: unknown) => {
      if (isRetryableRequestError(error)) throw error;
      return null;
    });
    if (loaded?.orgId !== orgId || !(path in loaded.responses)) return loadAlone();
    return loaded.responses[path] as T;
  };
}
