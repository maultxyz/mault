import { WIRING_GROUND_CANDIDATES_PER_SIDE } from "@/lib/constants/wiring-canvas";
import type {
  WiringControllerRole,
  WiringPoint,
  WiringRouteChoice,
  WiringRouteGeometry,
  WiringRouteSearchInput,
  WiringSignalLanes,
} from "@/lib/interfaces/wiring-canvas";

const CONTROLLER_ROLES: WiringControllerRole[] = ["gnd", "scl", "sda", "vcc", "sensorGnd"];

function permutationsOf<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) =>
    permutationsOf([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]),
  );
}

export function countWireCrossings(wires: WiringPoint[][][]): number {
  const segments = wires.flatMap((paths, owner) =>
    paths.flatMap((points) =>
      points.slice(1).map((finish, index) => {
        const start = points[index];
        return {
          owner,
          isHorizontal: start.y === finish.y,
          minX: Math.min(start.x, finish.x),
          maxX: Math.max(start.x, finish.x),
          minY: Math.min(start.y, finish.y),
          maxY: Math.max(start.y, finish.y),
        };
      }),
    ),
  );
  let crossings = 0;
  for (let first = 0; first < segments.length; first++) {
    for (let second = first + 1; second < segments.length; second++) {
      const a = segments[first];
      const b = segments[second];
      if (a.owner === b.owner) continue;
      if (a.isHorizontal !== b.isHorizontal) {
        const [horizontal, vertical] = a.isHorizontal ? [a, b] : [b, a];
        if (
          vertical.minX > horizontal.minX && vertical.minX < horizontal.maxX &&
          horizontal.minY > vertical.minY && horizontal.minY < vertical.maxY
        ) crossings++;
        continue;
      }
      const overlaps = a.isHorizontal
        ? a.minY === b.minY && Math.min(a.maxX, b.maxX) > Math.max(a.minX, b.minX)
        : a.minX === b.minX && Math.min(a.maxY, b.maxY) > Math.max(a.minY, b.minY);
      if (overlaps) crossings++;
    }
  }
  return crossings;
}

export function assignSignalLanes(geometry: WiringRouteGeometry, signalPinIds: string[]): WiringSignalLanes {
  const lowestFirst = (side: 0 | 1) =>
    signalPinIds
      .filter((pinId) => geometry.sideOf(pinId) === side)
      .sort((a, b) => geometry.pointOf(b).y - geometry.pointOf(a).y);
  const order = [...lowestFirst(1), ...lowestFirst(0)];
  const laneOf = new Map<string, number>();
  const busIndexOf = new Map<string, number>();
  let leftLanesUsed = 0;
  let rightLanesUsed = 0;
  order.forEach((pinId, busIndex) => {
    laneOf.set(pinId, geometry.sideOf(pinId) === 0 ? geometry.leftLaneX(leftLanesUsed++) : geometry.rightLaneX(rightLanesUsed++));
    busIndexOf.set(pinId, busIndex);
  });
  return { laneOf, busIndexOf, leftLanesUsed, rightLanesUsed };
}

export function routeControllerWires(
  geometry: WiringRouteGeometry,
  signalLanes: WiringSignalLanes,
  choice: WiringRouteChoice,
): Map<WiringControllerRole, WiringPoint[]> {
  let nextRight = signalLanes.rightLanesUsed;
  let nextLeft = signalLanes.leftLanesUsed;
  let nextTopBus = 0;
  let nextUnderBus = 0;
  const routes = new Map<WiringControllerRole, WiringPoint[]>();
  for (const role of choice.order) {
    const pinId = choice.pinOf[role];
    const start = geometry.pointOf(pinId);
    const target = geometry.targets[role];
    if (geometry.sideOf(pinId) === 1) {
      const lane = geometry.rightLaneX(nextRight++);
      routes.set(role, [start, { x: lane, y: start.y }, { x: lane, y: target.y }, target]);
      continue;
    }
    const lane = geometry.leftLaneX(nextLeft++);
    const busY = choice.underRoles.includes(role) ? geometry.underBusY(nextUnderBus++) : geometry.topBusY(nextTopBus++);
    const returnLane = geometry.rightLaneX(nextRight++);
    routes.set(role, [
      start,
      { x: lane, y: start.y },
      { x: lane, y: busY },
      { x: returnLane, y: busY },
      { x: returnLane, y: target.y },
      target,
    ]);
  }
  return routes;
}

function groundCandidates(geometry: WiringRouteGeometry, input: WiringRouteSearchInput): string[] {
  const targetMiddleY = (geometry.targets.gnd.y + geometry.targets.sensorGnd.y) / 2;
  const nearestOnSide = (side: 0 | 1) =>
    input.groundPinIds
      .filter((pinId) => geometry.sideOf(pinId) === side)
      .sort((a, b) => Math.abs(geometry.pointOf(a).y - targetMiddleY) - Math.abs(geometry.pointOf(b).y - targetMiddleY))
      .slice(0, WIRING_GROUND_CANDIDATES_PER_SIDE);
  const preferred = [input.preferredGround.gnd, input.preferredGround.sensorGnd];
  return [...new Set([...preferred, ...nearestOnSide(0), ...nearestOnSide(1)])];
}

export function chooseControllerRouting(
  geometryFor: (groundWagoIsUpper: boolean) => WiringRouteGeometry,
  input: WiringRouteSearchInput,
): WiringRouteChoice {
  const geometry = geometryFor(false);
  const signalLanes = assignSignalLanes(geometry, input.signalPinIds);
  const signalWires = input.signalPinIds.map((pinId) => {
    const start = geometry.pointOf(pinId);
    const lane = signalLanes.laneOf.get(pinId) ?? start.x;
    const busY = geometry.underBusY(CONTROLLER_ROLES.length + (signalLanes.busIndexOf.get(pinId) ?? 0));
    return [[start, { x: lane, y: start.y }, { x: lane, y: busY }]];
  });
  const grounds = groundCandidates(geometry, input);
  const pairs = grounds.flatMap((gnd) => grounds.filter((sensorGnd) => sensorGnd !== gnd).map((sensorGnd) => ({ gnd, sensorGnd })));
  const orders = permutationsOf(CONTROLLER_ROLES);
  let best: { choice: WiringRouteChoice; driverCrossings: number; signalCrossings: number } | null = null;
  for (const groundWagoIsUpper of [false, true]) {
    const arrangedGeometry = geometryFor(groundWagoIsUpper);
    for (const { gnd, sensorGnd } of pairs) {
      const pinOf = { ...input.fixedPins, gnd, sensorGnd };
      const leftRoles = CONTROLLER_ROLES.filter((role) => geometry.sideOf(pinOf[role]) === 0);
      for (const order of orders) {
        for (let mask = 0; mask < 2 ** leftRoles.length; mask++) {
          const choice = { pinOf, order, underRoles: leftRoles.filter((_, index) => mask & (1 << index)), groundWagoIsUpper };
          const wires = [...routeControllerWires(arrangedGeometry, signalLanes, choice).values()].map((points) => [points]);
          const driverCrossings = countWireCrossings(wires);
          if (best && driverCrossings > best.driverCrossings) continue;
          const signalCrossings = countWireCrossings([...signalWires, ...wires]) - driverCrossings;
          if (!best || driverCrossings < best.driverCrossings || signalCrossings < best.signalCrossings) {
            best = { choice, driverCrossings, signalCrossings };
            if (driverCrossings === 0 && signalCrossings === 0) return choice;
          }
        }
      }
    }
  }
  return (best as NonNullable<typeof best>).choice;
}
