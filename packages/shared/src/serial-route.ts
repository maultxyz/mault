import {
  PIPELINED_FEED_EXTRA_RESPONSE_TIMEOUT_MS,
  ROUTE_JAM_RECOVERY_PER_MODULE_MS,
  ROUTE_RESPONSE_TIMEOUT_MS,
  SERIAL_DEFAULT_RESPONSE_TIMEOUT_MS,
} from "./constants/serial-timing.constant";
import type { BinRoute } from "./interfaces/bin-routes.interface";
import { isFirmwareFeatureSupported } from "./constants/firmware.constant";
import { routeAllowsPipelinedFeed } from "./module-one-clearance";
import type {
  RouteOptions,
  SorterRouteRequest,
} from "./interfaces/serial-session.interface";

export function routeOptionsForFirmware(
  options: RouteOptions,
  firmwareVersion: string | null | undefined,
): RouteOptions {
  const overlap =
    !!options.overlap &&
    isFirmwareFeatureSupported(firmwareVersion, "overlappingRoutes");
  return {
    ...options,
    firmwareChecksLoadedCard: isFirmwareFeatureSupported(
      firmwareVersion,
      "sensorCheckedCommands",
    ),
    overlap,
    acceptsNextRouteAfterFeed: overlap && !firmwareVersion?.startsWith("pi-"),
  };
}

export function routeResponseTimeoutMs(
  route: BinRoute,
  feedNext: boolean,
): number {
  const modulesPassed = Math.max(0, route.module - 1);
  return (
    ROUTE_RESPONSE_TIMEOUT_MS +
    modulesPassed * ROUTE_JAM_RECOVERY_PER_MODULE_MS +
    (feedNext && routeAllowsPipelinedFeed(route)
      ? PIPELINED_FEED_EXTRA_RESPONSE_TIMEOUT_MS
      : 0)
  );
}

export async function requestSorterRoute(
  request: SorterRouteRequest,
  route: BinRoute,
  options: RouteOptions = {},
  timeoutMs = routeResponseTimeoutMs(route, !!options.feedNext),
  sensorTimeoutMs = SERIAL_DEFAULT_RESPONSE_TIMEOUT_MS,
) {
  const firmwareChecksLoadedCard =
    !!options.requireLoadedCard && !!options.firmwareChecksLoadedCard;
  if (options.requireLoadedCard && !firmwareChecksLoadedCard) {
    const sensors = await request({ readIR: true }, sensorTimeoutMs);
    if (
      !Array.isArray(sensors?.ir) ||
      sensors.ir[0] !== true ||
      sensors.error
    ) {
      return { noLoadedCard: true } as const;
    }
  }
  return request(
    {
      route: {
        module: route.module,
        direction: route.direction,
        ...(options.feedNext && routeAllowsPipelinedFeed(route)
          ? { feedNext: true }
          : {}),
        ...(!options.feedNext && options.announceModuleOneClear && routeAllowsPipelinedFeed(route)
          ? { announceClear: true }
          : {}),
        ...(firmwareChecksLoadedCard ? { requireLoaded: true } : {}),
        ...(options.overlap && !options.announceModuleOneClear
          ? { overlap: true }
          : {}),
      },
    },
    timeoutMs,
  );
}
