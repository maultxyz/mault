import { ScanFoilMap } from "@/features/cards/components/scan-foil-map";
import { useScanFoilMapImage } from "@/features/cards/api/use-scan-image";
import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/cards/api/use-scan-image", () => ({
  useScanImage: () => ({ data: "photo.jpg" }),
  useScanFoilMapImage: vi.fn(),
}));

const show = (foilMapUrl: string | undefined, orientation: "upright" | "rotated" = "upright") => {
  vi.mocked(useScanFoilMapImage).mockReturnValue({ data: foilMapUrl } as never);
  return render(
    <ScanFoilMap collectionGuid="collection" scanId="scan" cardName="Blastoise" orientation={orientation} />,
  );
};

it("shows the scan photo beside its map, turned like the photo", () => {
  show("map.jpg", "rotated");
  expect(screen.getByAltText("technicalDetails.foilMapPhoto").getAttribute("src")).toBe("photo.jpg");
  const map = screen.getByAltText("technicalDetails.foilMapImage");
  expect(map.getAttribute("src")).toBe("map.jpg");
  expect(map.parentElement?.className).toContain("rotate-180");
});

it("shows nothing for a scan without a map", () => {
  const { container } = show(undefined);
  expect(container.innerHTML).toBe("");
});
