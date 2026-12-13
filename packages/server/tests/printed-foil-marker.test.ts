import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contourToPoints,
  detectPrintedFoilMarkerOnCard,
  detectPrintedFoilMarkerRgba,
  dewarpRgba,
  OCR_CROP_HEIGHT,
  OCR_CROP_WIDTH,
  PRINTED_FOIL_MARKER_CROP_HEIGHT,
  PRINTED_FOIL_MARKER_CROP_WIDTH,
  printedFoilMarkerSourceBounds,
  rotateRgba180,
  type CardContour,
  type RgbaImage,
} from "@magic-vault/shared";

const SET_LINE_TOP = 845;
const LINE_HEIGHT = 11;

function blankCard(): RgbaImage {
  const data = new Uint8ClampedArray(OCR_CROP_WIDTH * OCR_CROP_HEIGHT * 4);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  return { width: OCR_CROP_WIDTH, height: OCR_CROP_HEIGHT, data };
}

function paint(image: RgbaImage, x: number, y: number) {
  const offset = (y * image.width + x) * 4;
  image.data[offset] = 255;
  image.data[offset + 1] = 255;
  image.data[offset + 2] = 255;
}

function block(
  image: RgbaImage,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < left + width; x++) paint(image, x, y);
  }
}

function star(image: RgbaImage, left: number, top: number, size: number) {
  const center = (size - 1) / 2;
  const points = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? size / 2 : (size / 2) * 0.45;
    return [
      center + radius * Math.cos(angle),
      center + radius * Math.sin(angle),
    ];
  });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
          inside = !inside;
        }
      }
      if (inside) paint(image, left + x, top + y);
    }
  }
}

function ellipse(
  image: RgbaImage,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = (x + 0.5 - width / 2) / (width / 2);
      const dy = (y + 0.5 - height / 2) / (height / 2);
      if (dx * dx + dy * dy <= 1) paint(image, left + x, top + y);
    }
  }
}

function collectorLine(
  marker: "star" | "dot" | "blurredBlob",
  {
    upperLineReachesSetLine = false,
    splitLanguageLetter = false,
    splitWideSetCodeLetter = false,
    wideGapAfterMarker = false,
  } = {},
): RgbaImage {
  const image = blankCard();
  for (let letter = 0; letter < 6; letter++)
    block(image, 30 + letter * 10, 826, 8, 9);
  if (upperLineReachesSetLine) block(image, 100, 826, 8, SET_LINE_TOP - 826);
  let x = 30;
  for (let letter = 0; letter < 3; letter++, x += 10) {
    if (splitWideSetCodeLetter && letter === 0) {
      block(image, x, SET_LINE_TOP, 6, LINE_HEIGHT);
      block(image, x + 7, SET_LINE_TOP, 6, LINE_HEIGHT);
      x += 5;
    } else {
      block(image, x, SET_LINE_TOP, 8, LINE_HEIGHT);
    }
  }
  x += 3;
  if (marker === "star") {
    star(image, x, SET_LINE_TOP, LINE_HEIGHT);
    x += LINE_HEIGHT + (wideGapAfterMarker ? 9 : 4);
  } else if (marker === "blurredBlob") {
    ellipse(image, x, SET_LINE_TOP - 1, 20, 13);
    x += 24;
  } else {
    block(image, x, SET_LINE_TOP + 4, 4, 4);
    x += 8;
  }
  for (let letter = 0; letter < 2; letter++, x += 10) {
    if (splitLanguageLetter && letter === 1) {
      block(image, x, SET_LINE_TOP, 3, LINE_HEIGHT);
      block(image, x + 4, SET_LINE_TOP, 4, LINE_HEIGHT);
    } else {
      block(image, x, SET_LINE_TOP, 8, LINE_HEIGHT);
    }
  }
  block(image, x + 14, SET_LINE_TOP, 30, LINE_HEIGHT);
  return image;
}

function scaledToFoilMarkerCrop(image: RgbaImage): RgbaImage {
  const width = PRINTED_FOIL_MARKER_CROP_WIDTH;
  const height = PRINTED_FOIL_MARKER_CROP_HEIGHT;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const sourceY = Math.floor((y * image.height) / height);
    for (let x = 0; x < width; x++) {
      const sourceX = Math.floor((x * image.width) / width);
      const from = (sourceY * image.width + sourceX) * 4;
      data.set(image.data.subarray(from, from + 4), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

test("the MTG collector line star is read as a foil marker", () => {
  assert.equal(
    detectPrintedFoilMarkerRgba(collectorLine("star"), "mtg").marker,
    "star",
  );
});

test("the MTG collector line dot is read as a non-foil marker", () => {
  assert.equal(
    detectPrintedFoilMarkerRgba(collectorLine("dot"), "mtg").marker,
    "dot",
  );
});

test("a blurred blob much wider than a letter is never read as a star", () => {
  assert.notEqual(
    detectPrintedFoilMarkerRgba(collectorLine("blurredBlob"), "mtg").marker,
    "star",
  );
});

test("the star is found when the line above nearly touches the set line", () => {
  assert.equal(
    detectPrintedFoilMarkerRgba(
      collectorLine("star", { upperLineReachesSetLine: true }),
      "mtg",
    ).marker,
    "star",
  );
});

test("a language letter split into pieces is still read as one letter", () => {
  assert.equal(
    detectPrintedFoilMarkerRgba(
      collectorLine("dot", { splitLanguageLetter: true }),
      "mtg",
    ).marker,
    "dot",
  );
  assert.equal(
    detectPrintedFoilMarkerRgba(
      collectorLine("star", { splitLanguageLetter: true }),
      "mtg",
    ).marker,
    "star",
  );
});

test("markers are read the same from the higher-resolution foil marker crop", () => {
  for (const marker of ["star", "dot"] as const) {
    assert.equal(
      detectPrintedFoilMarkerRgba(
        scaledToFoilMarkerCrop(collectorLine(marker)),
        "mtg",
      ).marker,
      marker,
    );
    assert.equal(
      detectPrintedFoilMarkerRgba(
        scaledToFoilMarkerCrop(
          collectorLine(marker, { splitLanguageLetter: true }),
        ),
        "mtg",
      ).marker,
      marker,
    );
  }
  assert.notEqual(
    detectPrintedFoilMarkerRgba(
      scaledToFoilMarkerCrop(collectorLine("blurredBlob")),
      "mtg",
    ).marker,
    "star",
  );
});

function dimmed(image: RgbaImage, brightest: number): RgbaImage {
  const data = Uint8ClampedArray.from(image.data, (value, index) =>
    index % 4 === 3 ? value : Math.round((value * brightest) / 255),
  );
  return { ...image, data };
}

test("markers are still read when the collector line is dimly lit", () => {
  for (const marker of ["star", "dot"] as const) {
    assert.equal(
      detectPrintedFoilMarkerRgba(dimmed(collectorLine(marker), 50), "mtg")
        .marker,
      marker,
    );
    assert.equal(
      detectPrintedFoilMarkerRgba(
        scaledToFoilMarkerCrop(dimmed(collectorLine(marker), 50)),
        "mtg",
      ).marker,
      marker,
    );
  }
});

test("a wide set code letter split in two does not shift the marker", () => {
  const line = collectorLine("star", {
    splitWideSetCodeLetter: true,
    wideGapAfterMarker: true,
  });
  assert.equal(detectPrintedFoilMarkerRgba(line, "mtg").marker, "star");
  assert.equal(
    detectPrintedFoilMarkerRgba(scaledToFoilMarkerCrop(line), "mtg").marker,
    "star",
  );
});

function cropOf(image: RgbaImage, x: number, y: number, width: number, height: number): RgbaImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    const from = ((y + row) * image.width + x) * 4;
    data.set(image.data.subarray(from, from + width * 4), row * width * 4);
  }
  return { width, height, data };
}

const TILTED_CARD_CONTOUR: CardContour = {
  topLeft: { x: 4, y: 2 },
  topRight: { x: 628, y: 6 },
  bottomRight: { x: 630, y: 879 },
  bottomLeft: { x: 0, y: 875 },
};

test("reading only the marker band from the frame matches the full foil marker crop", () => {
  for (const orientation of ["upright", "rotated"] as const) {
    for (const marker of ["star", "dot"] as const) {
      const card = collectorLine(marker);
      const frame = orientation === "rotated" ? rotateRgba180(card) : card;
      const corners = contourToPoints(TILTED_CARD_CONTOUR);
      const fullCrop = dewarpRgba(
        frame,
        TILTED_CARD_CONTOUR,
        PRINTED_FOIL_MARKER_CROP_WIDTH,
        PRINTED_FOIL_MARKER_CROP_HEIGHT,
      );
      const expected = detectPrintedFoilMarkerRgba(
        orientation === "rotated" ? rotateRgba180(fullCrop) : fullCrop,
        "mtg",
      );
      assert.equal(expected.marker, marker);
      assert.deepEqual(
        detectPrintedFoilMarkerOnCard(frame, corners, orientation, "mtg"),
        expected,
      );

      const bounds = printedFoilMarkerSourceBounds(corners, orientation, "mtg");
      assert.ok(bounds);
      const left = Math.max(0, bounds.x);
      const top = Math.max(0, bounds.y);
      const region = cropOf(
        frame,
        left,
        top,
        Math.min(frame.width, bounds.x + bounds.width) - left,
        Math.min(frame.height, bounds.y + bounds.height) - top,
      );
      assert.deepEqual(
        detectPrintedFoilMarkerOnCard(
          region,
          corners.map((point) => ({ x: point.x - left, y: point.y - top })),
          orientation,
          "mtg",
        ),
        expected,
      );
    }
  }
});

test("a card without a collector line reads no marker", () => {
  assert.equal(detectPrintedFoilMarkerRgba(blankCard(), "mtg").marker, null);
});

test("games without a foil marker band are never checked", () => {
  assert.equal(
    detectPrintedFoilMarkerRgba(collectorLine("star"), "pokemon").marker,
    null,
  );
});
