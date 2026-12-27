import { profileIdentityFrame } from "@/features/org-profile/lib/profile-identity-frame";
import type {
  ProfileIdentityBox,
  ProfileIdentityLayout,
  ProfileIdentityPlacement,
} from "@/lib/interfaces/org-profile";
import { useLayoutEffect, useRef } from "react";

function boxOf({ left, top, width, height }: DOMRect, offsetY: number): ProfileIdentityBox {
  return { left, top: top + offsetY, width, height };
}

function transformOf({ x, y, scale }: ProfileIdentityPlacement): string {
  return `translate(${x}px, ${y}px) scale(${scale})`;
}

export function usePinnedProfileIdentity() {
  const barRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const logoSpaceRef = useRef<HTMLDivElement>(null);
  const nameSpaceRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const bar = barRef.current;
    const slot = slotRef.current;
    const logo = logoRef.current;
    const name = nameRef.current;
    const logoSpace = logoSpaceRef.current;
    const nameSpace = nameSpaceRef.current;
    if (!bar || !slot || !logo || !name || !logoSpace || !nameSpace) return;
    const root = document.documentElement;
    const previousScrollPadding = root.style.scrollPaddingTop;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let layout: ProfileIdentityLayout | null = null;
    let nameInset = 0;

    const place = () => {
      if (!layout) return;
      const frame = profileIdentityFrame(layout, window.scrollY, reducedMotion.matches);
      logo.style.transform = transformOf(frame.logo);
      name.style.transform = transformOf({
        ...frame.name,
        x: frame.name.x - nameInset * frame.name.scale,
      });
      bar.dataset.scrolled = String(window.scrollY > 0);
    };
    const measure = () => {
      const barBox = bar.getBoundingClientRect();
      const nameBox = nameSpace.getBoundingClientRect();
      const text = document.createRange();
      text.selectNodeContents(nameSpace);
      const textBox = text.getBoundingClientRect();
      nameInset = textBox.left - nameBox.left;
      name.style.width = `${nameBox.width}px`;
      layout = {
        logo: boxOf(logoSpace.getBoundingClientRect(), window.scrollY),
        name: {
          left: textBox.left,
          top: nameBox.top + window.scrollY,
          width: textBox.width,
          height: nameBox.height,
        },
        slot: boxOf(slot.getBoundingClientRect(), -barBox.top),
        barHeight: barBox.height,
      };
      root.style.scrollPaddingTop = `${barBox.height}px`;
      place();
    };

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [bar, slot, logoSpace, nameSpace]) observer.observe(element);
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", measure);
    reducedMotion.addEventListener("change", place);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", measure);
      reducedMotion.removeEventListener("change", place);
      root.style.scrollPaddingTop = previousScrollPadding;
    };
  }, []);

  return { barRef, slotRef, logoRef, nameRef, logoSpaceRef, nameSpaceRef };
}
