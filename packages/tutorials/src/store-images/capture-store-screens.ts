import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser } from "playwright";
import { STORE_SCREEN_OVERRIDES_DIRECTORY, STORE_SCREENS_DIRECTORY } from "../lib/constants/store-image-paths";
import { STORE_SCREEN_LOADING_SELECTOR } from "../lib/constants/store-images";
import {
  TUTORIAL_LANGUAGE,
  TUTORIAL_PAGE_READY_TIMEOUT_MS,
  TUTORIAL_PAGE_SETTLE_MS,
  TUTORIAL_VIEWPORTS,
} from "../lib/constants/tutorial";
import { TUTORIAL_AUTH_STATE_PATH } from "../lib/constants/tutorial-paths";
import type { StoreScreens, StoreShot } from "../lib/interfaces/store-images";
import { storeScreenFileName } from "../lib/store-image-targets";
import {
  assertAppIsReachable,
  assertSavedSessionHasOrganization,
  prepareTutorialContext,
  tutorialBaseUrl,
} from "../record/browser-setup";
import { waitForAppPageReady } from "../record/tutorial-session";

function overridePathOf(shot: StoreShot): string {
  return path.join(STORE_SCREEN_OVERRIDES_DIRECTORY, storeScreenFileName(shot.key));
}

async function captureShot(browser: Browser, shot: StoreShot, appPath: string): Promise<void> {
  const viewport = TUTORIAL_VIEWPORTS[shot.viewport];
  const context = await browser.newContext({
    storageState: TUTORIAL_AUTH_STATE_PATH,
    viewport: { width: viewport.cssWidth, height: viewport.cssHeight },
    deviceScaleFactor: viewport.deviceScaleFactor,
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    locale: TUTORIAL_LANGUAGE,
    colorScheme: "light",
  });
  try {
    await prepareTutorialContext(context, TUTORIAL_LANGUAGE, viewport);
    const page = await context.newPage();
    await page.goto(new URL(appPath, tutorialBaseUrl()).toString());
    await waitForAppPageReady(page);
    await page
      .locator(STORE_SCREEN_LOADING_SELECTOR)
      .first()
      .waitFor({ state: "detached", timeout: TUTORIAL_PAGE_READY_TIMEOUT_MS });
    await page.waitForTimeout(TUTORIAL_PAGE_SETTLE_MS);
    await page.screenshot({ path: path.join(STORE_SCREENS_DIRECTORY, storeScreenFileName(shot.key)) });
  } finally {
    await context.close();
  }
}

export async function captureStoreScreens(shots: readonly StoreShot[], skipsCapture: boolean): Promise<StoreScreens> {
  mkdirSync(STORE_SCREENS_DIRECTORY, { recursive: true });
  const availableShotKeys = new Set<string>();
  const deviceScreenshotKeys = new Set<string>();
  const shotsToCapture: StoreShot[] = [];
  for (const shot of shots) {
    const screenPath = path.join(STORE_SCREENS_DIRECTORY, storeScreenFileName(shot.key));
    if (existsSync(overridePathOf(shot))) {
      copyFileSync(overridePathOf(shot), screenPath);
      availableShotKeys.add(shot.key);
      deviceScreenshotKeys.add(shot.key);
      console.log(`Using your own screenshot for "${shot.key}"`);
    } else if (shot.appPath && !skipsCapture) {
      shotsToCapture.push(shot);
    } else if (shot.appPath && existsSync(screenPath)) {
      availableShotKeys.add(shot.key);
    } else {
      console.warn(`Skipping "${shot.key}": add ${overridePathOf(shot)} to include it.`);
    }
  }
  if (shotsToCapture.length === 0) return { availableShotKeys, deviceScreenshotKeys };

  if (!existsSync(TUTORIAL_AUTH_STATE_PATH)) {
    throw new Error(
      "No saved session. Run `pnpm --filter @magic-vault/tutorials sign-in` and sign in with the demo account first.",
    );
  }
  assertSavedSessionHasOrganization(TUTORIAL_AUTH_STATE_PATH);
  await assertAppIsReachable(tutorialBaseUrl());
  const browser = await chromium.launch();
  try {
    for (const shot of shotsToCapture) {
      console.log(`Capturing ${shot.key} (${shot.viewport})`);
      await captureShot(browser, shot, shot.appPath ?? "/");
      availableShotKeys.add(shot.key);
    }
  } finally {
    await browser.close();
  }
  return { availableShotKeys, deviceScreenshotKeys };
}
