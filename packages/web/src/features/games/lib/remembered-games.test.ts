import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Game } from "@magic-vault/shared";
import { REMEMBERED_GAMES_MAX_AGE_MS } from "@/lib/constants/games";
import { forgetRememberedGames, readRememberedGames, rememberGames } from "./remembered-games";

const games = [{ guid: "game", key: "mtg" }] as Game[];

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("__APP_VERSION__", "1.0.0");
  localStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("returns the saved games until they are too old", () => {
  rememberGames(games);
  expect(readRememberedGames()).toEqual(games);
  vi.advanceTimersByTime(REMEMBERED_GAMES_MAX_AGE_MS);
  expect(readRememberedGames()).toBeUndefined();
});

it("ignores games saved by another app version", () => {
  rememberGames(games);
  vi.stubGlobal("__APP_VERSION__", "1.0.1");
  expect(readRememberedGames()).toBeUndefined();
});

it("ignores an empty list, unreadable data and forgotten games", () => {
  rememberGames([]);
  expect(readRememberedGames()).toBeUndefined();
  rememberGames(games);
  forgetRememberedGames();
  expect(readRememberedGames()).toBeUndefined();
  localStorage.setItem("mault:remembered-games", "{");
  expect(readRememberedGames()).toBeUndefined();
});
