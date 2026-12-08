import { pixelColorRowsOf, pixelRunsOfColorRows, type PixelRuns, type PixelSprite } from "@magic-vault/shared";
import type { SeasonalGarland } from "@/lib/interfaces/seasonal";

export function garlandPixelRuns(garland: SeasonalGarland): PixelRuns {
  const segmentRows = garland.segments.map(pixelColorRowsOf);
  return pixelRunsOfColorRows(
    segmentRows[0].map((_, rowIndex) => segmentRows.flatMap((rows) => rows[rowIndex])),
  );
}

export function pixelSpriteDataUrl(sprite: PixelSprite): string {
  const rects = pixelRunsOfColorRows(pixelColorRowsOf(sprite)).runs.map(
    (run) => `<rect x="${run.x}" y="${run.y}" width="${run.width}" height="1" fill="${run.color}"/>`,
  );
  const width = sprite.rows[0]?.length ?? 0;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${sprite.rows.length}" shape-rendering="crispEdges">${rects.join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
