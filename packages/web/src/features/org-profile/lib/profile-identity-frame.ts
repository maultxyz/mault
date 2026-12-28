import {
  ORG_PROFILE_PINNED_NAME_GAP_PX,
  ORG_PROFILE_PINNED_NAME_SCALE,
} from "@/lib/constants/org-profile";
import type {
  ProfileIdentityBox,
  ProfileIdentityFrame,
  ProfileIdentityLayout,
  ProfileIdentityPlacement,
} from "@/lib/interfaces/org-profile";

function placementBetween(
  from: ProfileIdentityBox,
  to: ProfileIdentityPlacement,
  progress: number,
): ProfileIdentityPlacement {
  return {
    x: from.left + (to.x - from.left) * progress,
    y: from.top + (to.y - from.top) * progress,
    scale: 1 + (to.scale - 1) * progress,
  };
}

export function profileIdentityFrame(
  { logo, name, slot, barHeight }: ProfileIdentityLayout,
  scrollY: number,
  prefersReducedMotion: boolean,
): ProfileIdentityFrame {
  const scrolled = Math.max(0, scrollY);
  const pinDistance = Math.max(1, name.top + name.height - barHeight);
  const progress = Math.min(1, scrolled / pinDistance);
  if (prefersReducedMotion && progress < 1) {
    return {
      logo: { x: logo.left, y: logo.top - scrolled, scale: 1 },
      name: { x: name.left, y: name.top - scrolled, scale: 1 },
    };
  }
  const logoScale = Math.min(1, slot.height / Math.max(1, logo.height));
  const nameLeft = slot.left + logo.width * logoScale + ORG_PROFILE_PINNED_NAME_GAP_PX;
  const nameScale = Math.min(
    ORG_PROFILE_PINNED_NAME_SCALE,
    Math.max(0, slot.left + slot.width - nameLeft) / Math.max(1, name.width),
    slot.height / Math.max(1, name.height),
  );
  return {
    logo: placementBetween(
      logo,
      { x: slot.left, y: slot.top + (slot.height - logo.height * logoScale) / 2, scale: logoScale },
      1 - (1 - progress) ** 2,
    ),
    name: placementBetween(
      name,
      { x: nameLeft, y: slot.top + (slot.height - name.height * nameScale) / 2, scale: nameScale },
      progress,
    ),
  };
}
