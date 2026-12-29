import {
  BOARD_TYPES,
  KIT_BOARD_TYPE,
  KIT_MODULE_COUNT,
  DEFAULT_ESP32_MOUNT_TYPE,
  BUILD_SETUP_KIT_VALUES,
  BUILD_SETUP_PARAMS,
  DEFAULT_BUILD_SETUP,
  ESP32_MOUNT_TYPES,
  FEEDER_TYPES,
  KIT_TYPES,
  MAX_MODULES,
  MIN_MODULES,
} from "@/lib/constants/build";
import type {
  BoardType,
  BuildSetupState,
  BuildSetupValue,
  Esp32MountType,
  FeederType,
  KitType,
} from "@/lib/interfaces/build";
import { buildGuideVersion } from "@/features/build/lib/build-guide-versions";
import { useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";

function clampModuleCount(value: number): number {
  return Math.min(MAX_MODULES, Math.max(MIN_MODULES, Math.round(value)));
}

export function parseBuildSetup(search: string): BuildSetupState {
  const params = new URLSearchParams(search);
  const board = params.get(BUILD_SETUP_PARAMS.boardType);
  const mount = params.get(BUILD_SETUP_PARAMS.mountType);
  const modules = Number(params.get(BUILD_SETUP_PARAMS.moduleCount));
  const kitParam = params.get(BUILD_SETUP_PARAMS.usingKit);
  const feeder = params.get(BUILD_SETUP_PARAMS.feederType);
  const feederType = FEEDER_TYPES.includes(feeder as FeederType)
    ? (feeder as FeederType)
    : DEFAULT_BUILD_SETUP.feederType;
  const guideVersion = buildGuideVersion(
    params.get(BUILD_SETUP_PARAMS.guideVersion),
  ).key;
  const kitTypeParam = params.get(BUILD_SETUP_PARAMS.kitType);
  const kitType = KIT_TYPES.includes(kitTypeParam as KitType)
    ? (kitTypeParam as KitType)
    : DEFAULT_BUILD_SETUP.kitType;
  const moduleCount =
    Number.isInteger(modules) &&
    modules >= MIN_MODULES &&
    modules <= MAX_MODULES
      ? modules
      : DEFAULT_BUILD_SETUP.moduleCount;
  const hasSourcingOwnChoice =
    board !== null ||
    mount !== null ||
    params.has(BUILD_SETUP_PARAMS.moduleCount);
  const usingKit =
    kitParam === BUILD_SETUP_KIT_VALUES.kit
      ? true
      : kitParam === BUILD_SETUP_KIT_VALUES.diy ||
          (hasSourcingOwnChoice && kitType !== "allInOne")
        ? false
        : DEFAULT_BUILD_SETUP.usingKit;
  if (usingKit)
    return {
      boardType: KIT_BOARD_TYPE,
      mountType: DEFAULT_ESP32_MOUNT_TYPE,
      moduleCount: kitType === "allInOne" ? moduleCount : KIT_MODULE_COUNT,
      usingKit: true,
      kitType,
      feederType,
      guideVersion,
    };
  return {
    boardType: BOARD_TYPES.includes(board as BoardType)
      ? (board as BoardType)
      : DEFAULT_BUILD_SETUP.boardType,
    mountType: ESP32_MOUNT_TYPES.includes(mount as Esp32MountType)
      ? (mount as Esp32MountType)
      : DEFAULT_BUILD_SETUP.mountType,
    moduleCount,
    usingKit: false,
    kitType: DEFAULT_BUILD_SETUP.kitType,
    feederType,
    guideVersion,
  };
}

export function writeBuildSetup(search: string, setup: BuildSetupState): string {
  const params = new URLSearchParams(search);
  const values: Record<keyof BuildSetupState, string | null> = {
    boardType:
      setup.boardType === DEFAULT_BUILD_SETUP.boardType
        ? null
        : setup.boardType,
    mountType:
      setup.mountType === DEFAULT_BUILD_SETUP.mountType
        ? null
        : setup.mountType,
    moduleCount:
      setup.moduleCount === DEFAULT_BUILD_SETUP.moduleCount
        ? null
        : String(setup.moduleCount),
    usingKit:
      setup.usingKit === DEFAULT_BUILD_SETUP.usingKit
        ? null
        : setup.usingKit
          ? BUILD_SETUP_KIT_VALUES.kit
          : BUILD_SETUP_KIT_VALUES.diy,
    kitType:
      !setup.usingKit || setup.kitType === DEFAULT_BUILD_SETUP.kitType
        ? null
        : setup.kitType,
    feederType:
      setup.feederType === DEFAULT_BUILD_SETUP.feederType
        ? null
        : setup.feederType,
    guideVersion:
      setup.guideVersion === DEFAULT_BUILD_SETUP.guideVersion
        ? null
        : setup.guideVersion,
  };
  for (const key of Object.keys(values) as (keyof BuildSetupState)[]) {
    const value = values[key];
    if (value === null) params.delete(BUILD_SETUP_PARAMS[key]);
    else params.set(BUILD_SETUP_PARAMS[key], value);
  }
  const next = params.toString();
  return next ? `?${next}` : "";
}

export function useBuildSetup(): BuildSetupValue {
  const { search } = useLocation();
  const navigate = useNavigate();
  const setup = useMemo(() => parseBuildSetup(search), [search]);

  const updateSetup = useCallback(
    (patch: Partial<BuildSetupState>) => {
      const current = parseBuildSetup(window.location.search);
      const next = { ...current, ...patch };
      if (patch.moduleCount !== undefined) {
        next.moduleCount = clampModuleCount(patch.moduleCount);
      }
      navigate(
        {
          search: writeBuildSetup(window.location.search, next),
          hash: window.location.hash,
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [navigate],
  );

  return {
    ...setup,
    usesAllInOneBoard: setup.usingKit && setup.kitType === "allInOne",
    updateSetup,
  };
}
