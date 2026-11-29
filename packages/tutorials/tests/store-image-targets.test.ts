import assert from "node:assert/strict";
import { test } from "node:test";
import { STORE_SHOTS } from "../src/lib/constants/store-images";
import { buildStoreImageTargets, parseStoreImagesRunOptions } from "../src/lib/store-image-targets";

const everyShotKey = new Set(STORE_SHOTS.map((shot) => shot.key));

test("iOS gets both iPhone sizes for every phone shot, numbered in order", () => {
  const targets = buildStoreImageTargets(["ios"], everyShotKey);
  const phoneShotCount = STORE_SHOTS.filter((shot) => shot.stores.includes("ios")).length;
  assert.equal(targets.length, phoneShotCount * 2);
  assert.equal(targets[0]?.relativeOutputPath, "ios/iphone-6.9-inch/01-home.jpg");
  assert.deepEqual(
    [targets[0]?.props.width, targets[0]?.props.height],
    [1320, 2868],
  );
});

test("screenshots of one size know their slide position for alternating backgrounds", () => {
  const targets = buildStoreImageTargets(["android"], everyShotKey).filter(
    (target) => target.props.layout === "phone",
  );
  assert.deepEqual(
    targets.map((target) => target.props.slideIndex),
    targets.map((_, index) => index),
  );
});

test("every shot highlights words that appear in its headline", () => {
  for (const shot of STORE_SHOTS) {
    assert.ok(shot.headline.includes(shot.highlightedWords), shot.key);
  }
});

test("a shot with no screen is left out and the rest are renumbered", () => {
  const targets = buildStoreImageTargets(["chrome"], new Set(["extension-library"]));
  const screenshots = targets.filter((target) => target.props.layout === "browser");
  assert.deepEqual(
    screenshots.map((target) => target.relativeOutputPath),
    ["chrome/screenshots/01-extension-library.jpg"],
  );
});

test("Android includes the feature graphic and a PNG icon", () => {
  const paths = buildStoreImageTargets(["android"], everyShotKey).map((target) => target.relativeOutputPath);
  assert.ok(paths.includes("android/feature-graphic-1024x500.jpg"));
  assert.ok(paths.includes("android/icon-512.png"));
});

test("store options parse and reject unknown stores", () => {
  assert.deepEqual(parseStoreImagesRunOptions(["--store", "ios,chrome", "--skip-capture"]), {
    storeNames: ["ios", "chrome"],
    skipsCapture: true,
  });
  assert.throws(() => parseStoreImagesRunOptions(["--store", "windows"]));
});
