import { describe, expect, it } from "vitest";
import { profileIdentityFrame } from "./profile-identity-frame";

const layout = {
  logo: { left: 147, top: 64, width: 96, height: 96 },
  name: { left: 70, top: 176, width: 250, height: 32 },
  slot: { left: 16, top: 10, width: 270, height: 36 },
  barHeight: 56,
};

describe("profileIdentityFrame", () => {
  it("starts at full size in its place on the page", () => {
    expect(profileIdentityFrame(layout, -20, false)).toEqual({
      logo: { x: 147, y: 64, scale: 1 },
      name: { x: 70, y: 176, scale: 1 },
    });
  });

  it.each([false, true])("ends small and left aligned in the bar (reduced motion: %s)", (reduced) => {
    const { logo, name } = profileIdentityFrame(layout, 5000, reduced);
    expect(logo).toEqual({ x: 16, y: 10, scale: 0.375 });
    expect(name.x).toBe(62);
    expect(name.scale).toBeCloseTo(0.5);
  });

  it("shrinks a long name until it fits beside the buttons", () => {
    const name = { ...layout.name, left: 16, width: 358, height: 96 };
    const pinned = profileIdentityFrame({ ...layout, name }, 5000, false).name;
    expect(pinned.x + name.width * pinned.scale).toBeLessThanOrEqual(286);
    expect(name.height * pinned.scale).toBeLessThanOrEqual(36);
  });

  it("scrolls with the page until it pins when motion is reduced", () => {
    expect(profileIdentityFrame(layout, 100, true).name).toEqual({ x: 70, y: 76, scale: 1 });
  });
});
