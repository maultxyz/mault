import { expect, it } from "vitest";
import {
  connectedCameraName,
  shortCameraName,
} from "@/features/scanner/lib/camera-pill-name";

const webcam = { deviceId: "cam-1", label: "Logitech BRIO (046d:085e)" } as MediaDeviceInfo;

it("uses the selected camera's name without its USB id", () => {
  expect(connectedCameraName([webcam], [], "cam-1")).toBe("Logitech BRIO");
  expect(connectedCameraName([webcam], [], null)).toBeNull();
  expect(connectedCameraName([{ ...webcam, label: "" } as MediaDeviceInfo], [], "cam-1")).toBeNull();
});

it("keeps names to 10 characters", () => {
  expect(shortCameraName("Logitech BRIO")).toBe("Logitech…");
  expect(shortCameraName("FaceTime HD")).toBe("FaceTime…");
  expect(shortCameraName("C920")).toBe("C920");
  expect(shortCameraName("Logitech C")).toBe("Logitech C");
});
