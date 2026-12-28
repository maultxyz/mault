import type { OrgProfileLink } from "@magic-vault/shared";
import { describe, expect, it } from "vitest";
import { groupPublicProfileLinks } from "./profile-link-groups";

const link = (kind: OrgProfileLink["kind"], label = ""): OrgProfileLink => ({
  kind,
  label,
  url: `https://example.com/${kind}`,
});

describe("groupPublicProfileLinks", () => {
  it("shows socials without button text as icons and keeps the owner's order", () => {
    const { socialLinks, buttonLinks } = groupPublicProfileLinks([
      link("discord"),
      link("tcgplayer"),
      link("instagram", "New arrivals"),
      link("instagram"),
      link("website"),
    ]);
    expect(socialLinks.map(({ kind }) => kind)).toEqual(["discord", "instagram"]);
    expect(buttonLinks.map(({ kind }) => kind)).toEqual(["tcgplayer", "instagram", "website"]);
  });
});
