import { openChosenCamera, readChosenCameraId, saveChosenCameraId } from "@/features/scanner/lib/camera-choice";
import { beforeEach, expect, it, vi } from "vitest";

const stream = {} as MediaStream;
beforeEach(() => localStorage.clear());

it("opens the default camera until one is chosen, then the chosen one", async () => {
  const open = vi.fn().mockResolvedValue(stream);
  await openChosenCamera(open);
  saveChosenCameraId("wide");
  await openChosenCamera(open);
  expect(open.mock.calls).toEqual([[undefined], ["wide"]]);
});

it("forgets a camera that can't be opened and uses the default one", async () => {
  saveChosenCameraId("unplugged");
  const open = vi.fn().mockRejectedValueOnce(new Error("gone")).mockResolvedValue(stream);
  expect(await openChosenCamera(open)).toBe(stream);
  expect(readChosenCameraId()).toBeNull();
});

it("keeps the choice when opening was cancelled", async () => {
  saveChosenCameraId("wide");
  const open = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"));
  await expect(openChosenCamera(open)).rejects.toMatchObject({ name: "AbortError" });
  expect(open).toHaveBeenCalledOnce();
  expect(readChosenCameraId()).toBe("wide");
});
