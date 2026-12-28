import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopLogo } from "./shop-logo";

const sources = (container: HTMLElement) =>
  [...container.querySelectorAll("img")].map((image) => image.getAttribute("src"));

describe("ShopLogo", () => {
  it("renders each logo for its own mode", () => {
    const { container } = render(<ShopLogo logos={{ lightUrl: "/light", darkUrl: "/dark" }} />);
    const [light, dark] = container.querySelectorAll("img");
    expect(light.getAttribute("src")).toBe("/light");
    expect(light.className).toContain("dark:hidden");
    expect(dark.getAttribute("src")).toBe("/dark");
    expect(dark.className).toContain("dark:block");
  });

  it("uses the only logo in both modes", () => {
    const { container } = render(<ShopLogo logos={{ lightUrl: null, darkUrl: "/dark" }} />);
    expect(sources(container)).toEqual(["/dark"]);
    expect(container.querySelector("img")?.className).not.toContain("hidden");
  });

  it("falls back when there is no logo or none loads", () => {
    const { container, rerender } = render(<ShopLogo logos={undefined} fallback={<p>shop</p>} />);
    expect(container.textContent).toBe("shop");
    rerender(<ShopLogo logos={{ lightUrl: "/light", darkUrl: null }} fallback={<p>shop</p>} />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.textContent).toBe("shop");
  });
});
