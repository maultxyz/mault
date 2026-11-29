import { STORE_IMAGES_OUTPUT_DIRECTORY } from "./lib/constants/store-image-paths";
import { STORE_NAMES } from "./lib/constants/store-images";
import {
  buildStoreImageTargets,
  parseStoreImagesRunOptions,
  storeShotsFor,
} from "./lib/store-image-targets";
import { captureStoreScreens } from "./store-images/capture-store-screens";
import { renderStoreImages } from "./store-images/render-store-images";

const options = parseStoreImagesRunOptions(process.argv.slice(2));
const storeNames = options.storeNames ?? STORE_NAMES;
const { availableShotKeys, deviceScreenshotKeys } = await captureStoreScreens(storeShotsFor(storeNames), options.skipsCapture);
const images = await renderStoreImages(buildStoreImageTargets(storeNames, availableShotKeys, deviceScreenshotKeys));
console.log(`Done. ${images.length} image(s) in ${STORE_IMAGES_OUTPUT_DIRECTORY}:`);
console.log(images.join("\n"));
