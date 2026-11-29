import path from "node:path";
import { TUTORIALS_OUTPUT_DIRECTORY, TUTORIALS_PACKAGE_ROOT } from "./tutorial-paths";

export const STORE_IMAGES_OUTPUT_DIRECTORY = path.join(TUTORIALS_OUTPUT_DIRECTORY, "store-images");
export const STORE_SCREENS_DIRECTORY_NAME = ".screens";
export const STORE_SCREENS_DIRECTORY = path.join(STORE_IMAGES_OUTPUT_DIRECTORY, STORE_SCREENS_DIRECTORY_NAME);
export const STORE_SCREEN_OVERRIDES_DIRECTORY = path.join(TUTORIALS_PACKAGE_ROOT, "store-screens");
export const STORE_APP_ICON_SOURCE_PATH = path.resolve(TUTORIALS_PACKAGE_ROOT, "..", "mobile", "assets", "icon.png");
