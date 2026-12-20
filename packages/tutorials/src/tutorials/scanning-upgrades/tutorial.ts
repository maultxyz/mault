import { defineTutorial } from "../../lib/tutorial-sources";

const SCANNING_SETTINGS_PATH = "/app/settings/scanning";
const SCANNER_PAGE_PATH = "/app";
const CARDS_TO_SCAN = ["Birds of Paradise", "Dark Ritual", "Swords to Plowshares"];

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default defineTutorial({
  startPath: SCANNING_SETTINGS_PATH,
  viewports: ["desktop"],
  async run(tutorial) {
    const { page, ui } = tutorial;
    const fullResolutionSwitch = page.getByRole("switch", { name: ui("settings:fullResolutionScanPhotos.toggleLabel") });
    const unidentifiedSwitch = page.getByRole("switch", { name: ui("settings:secondAttempt.unidentifiedLabel") });
    const ambiguousSwitch = page.getByRole("switch", { name: ui("settings:secondAttempt.ambiguousLabel") });
    const saveBar = page.getByRole("region", { name: ui("common:unsavedChanges.message") });
    const selectCheckbox = (cardName: string) =>
      page.getByRole("checkbox", { name: ui("cards:scannedCardTable.selectRow", { name: cardName }), exact: true });
    const scanOptionsButton = page
      .getByRole("button", { name: new RegExp(`^${escapeRegExp(ui("scanner:scannerControls.scanOptions"))}`) })
      .first();
    const markBar = page.getByRole("region", { name: ui("scanner:scanMark.label") });
    const lastScannedCardName = CARDS_TO_SCAN[CARDS_TO_SCAN.length - 1];
    const copiesBeforeScanning = new Map<string, number>();

    async function scanCard(cardName: string) {
      const copiesBefore = copiesBeforeScanning.get(cardName) ?? 0;
      await tutorial.showCardToCamera(cardName);
      await selectCheckbox(cardName).nth(copiesBefore).waitFor({ state: "attached", timeout: 45_000 });
      await tutorial.clearCamera();
    }

    await tutorial.step("intro", async () => {
      await fullResolutionSwitch.waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("fullResolution", async () => {
      await tutorial.hover(page.getByText(ui("settings:fullResolutionScanPhotos.heading"), { exact: true }).first(), {
        zoomsIn: true,
      });
    });

    await tutorial.step("turnOnFullResolution", async () => {
      if ((await fullResolutionSwitch.getAttribute("aria-checked")) === "true") {
        await tutorial.hover(fullResolutionSwitch, { zoomsIn: true });
        return;
      }
      await tutorial.click(fullResolutionSwitch);
    });

    await tutorial.step("secondAttempt", async () => {
      await tutorial.hover(unidentifiedSwitch, { zoomsIn: true });
    });

    await tutorial.step("secondAttemptChoices", async () => {
      await tutorial.hover(ambiguousSwitch, { zoomsIn: true });
    });

    await tutorial.step("saveOrDiscard", async () => {
      if (!(await saveBar.isVisible())) return;
      await tutorial.click(saveBar.getByRole("button", { name: ui("common:unsavedChanges.discard") }));
      await saveBar.waitFor({ state: "hidden" });
    });

    await tutorial.step("openScanner", async () => {
      await tutorial.goto(SCANNER_PAGE_PATH);
      await page.getByRole("button", { name: ui("scanner:scannerControls.start") }).first().waitFor();
      for (const cardName of CARDS_TO_SCAN) {
        copiesBeforeScanning.set(cardName, await selectCheckbox(cardName).count());
      }
      tutorial.zoomOut();
    });

    await tutorial.step("scanOptions", async () => {
      await tutorial.click(scanOptionsButton);
    });

    await tutorial.step("allowDuplicates", async () => {
      await tutorial.hover(
        page.getByRole("menuitemcheckbox", { name: new RegExp(escapeRegExp(ui("scanner:mobileScan.allowDuplicates"))) }),
        { zoomsIn: true },
      );
      await tutorial.press("Escape");
      await scanOptionsButton.blur();
      await page.getByRole("menu").waitFor({ state: "hidden" });
    });

    await tutorial.step("startScanning", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("scanner:scannerControls.start") }).first());
      tutorial.zoomOut();
    });

    await tutorial.step("scanFirstCard", async () => {
      await scanCard(CARDS_TO_SCAN[0]);
    });

    await tutorial.step("scanMoreCards", async () => {
      for (const cardName of CARDS_TO_SCAN.slice(1)) {
        await tutorial.pause(1200);
        await scanCard(cardName);
      }
    });

    await tutorial.step("markBar", async () => {
      await markBar.getByText(lastScannedCardName, { exact: true }).waitFor();
      await tutorial.hover(markBar, { zoomsIn: true });
    });

    await tutorial.step("markCondition", async () => {
      await tutorial.click(markBar.getByRole("button", { name: ui("cards:condition.names.LP"), exact: true }));
    });

    await tutorial.step("markFinish", async () => {
      const finishControl = markBar.getByLabel(ui("scanner:scanMark.finish"), { exact: true });
      await tutorial.hover((await finishControl.isVisible()) ? finishControl : markBar, { zoomsIn: true });
    });

    await tutorial.step("pauseScanning", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("scanner:scannerControls.pause"), exact: true }));
    });

    await tutorial.step("selectScannedCards", async () => {
      for (const cardName of CARDS_TO_SCAN) {
        await tutorial.click(selectCheckbox(cardName).first());
      }
    });

    await tutorial.step("removeCards", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("cards:cardGrid.delete"), exact: true }));
      await tutorial.click(page.getByRole("dialog").getByRole("button", { name: ui("common:actions.delete") }));
    });

    await tutorial.step("done", async () => {
      const removedToast = page.getByText(ui("scanner:scannedCards.removed.title", { count: CARDS_TO_SCAN.length }));
      await removedToast.first().waitFor();
      tutorial.zoomOut();
      await removedToast.first().waitFor({ state: "hidden", timeout: 30_000 });
    });
  },
});
