import type { Page } from "playwright";
import { defineTutorial } from "../../lib/tutorial-sources";

const SETTINGS_PATH = "/app/settings";
const EXPORTS_SETTINGS_PATH = "/app/settings/exports";
const COLLECTIONS_PATH = "/app/collections";
const DEMO_COLLECTION_NAME = "Magic bulk";
const DEMO_TEMPLATE_NAME = "Store spreadsheet";
const PRICE_COLUMN_HEADER = "Price";
const PRICE_COLUMN_MOVES_UP = 4;
const MAX_LEFTOVER_TEMPLATES = 5;

async function deleteTemplateNamed(page: Page, deleteLabel: string, deleteConfirmLabel: string) {
  const deleteButton = page.getByRole("button", { name: deleteLabel, exact: true });
  for (let attempt = 0; attempt < MAX_LEFTOVER_TEMPLATES; attempt += 1) {
    if ((await deleteButton.count()) === 0) return;
    await deleteButton.first().click();
    await page.getByRole("dialog").getByRole("button", { name: deleteConfirmLabel, exact: true }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
  }
}

export default defineTutorial({
  startPath: SETTINGS_PATH,
  viewports: ["desktop"],
  async prepare(tutorial) {
    const { page, ui } = tutorial;
    await tutorial.goto(EXPORTS_SETTINGS_PATH);
    await page.getByRole("button", { name: ui("settings:csvExports.list.add") }).waitFor();
    await deleteTemplateNamed(
      page,
      ui("settings:csvExports.list.delete", { name: DEMO_TEMPLATE_NAME }),
      ui("common:actions.delete"),
    );
    await tutorial.goto(SETTINGS_PATH);
  },
  async run(tutorial) {
    const { page, ui } = tutorial;
    const dialog = page.getByRole("dialog");
    const menu = page.getByRole("menu");
    const priceColumnLabel = ui("settings:csvExports.copyColumns.price");
    const deleteTemplateLabel = ui("settings:csvExports.list.delete", { name: DEMO_TEMPLATE_NAME });

    await tutorial.step("openExports", async () => {
      await tutorial.click(page.getByRole("link", { name: ui("settings:sections.exports") }).first());
      await page.getByRole("button", { name: ui("settings:csvExports.list.add") }).waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("newTemplate", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("settings:csvExports.list.add") }));
      await dialog.getByRole("heading", { name: ui("settings:csvExports.dialog.addTitle") }).waitFor();
    });

    await tutorial.step("nameTemplate", async () => {
      await tutorial.type(dialog.getByLabel(ui("settings:csvExports.dialog.name"), { exact: true }), DEMO_TEMPLATE_NAME);
    });

    await tutorial.step("pickGame", async () => {
      await tutorial.click(dialog.getByRole("combobox", { name: ui("settings:csvExports.dialog.game") }));
      await tutorial.click(page.getByRole("option", { name: /^Magic/ }).first());
    });

    await tutorial.step("addColumn", async () => {
      await tutorial.click(dialog.getByRole("combobox", { name: ui("settings:csvExports.dialog.addColumn") }));
      const copyColumnsGroup = page.getByRole("group", { name: ui("settings:csvExports.dialog.copyColumnsGroup") });
      await tutorial.click(
        copyColumnsGroup.getByRole("option", { name: ui("settings:csvExports.copyColumns.rarity"), exact: true }),
      );
    });

    await tutorial.step("reorderColumns", async () => {
      const moveUpButton = dialog.getByRole("button", {
        name: ui("settings:csvExports.dialog.moveUp", { column: priceColumnLabel }),
      });
      for (let move = 0; move < PRICE_COLUMN_MOVES_UP; move += 1) {
        await tutorial.click(moveUpButton);
      }
    });

    await tutorial.step("renameHeader", async () => {
      await tutorial.type(
        dialog.getByLabel(ui("settings:csvExports.dialog.headerFor", { column: priceColumnLabel })),
        PRICE_COLUMN_HEADER,
      );
    });

    await tutorial.step("saveTemplate", async () => {
      await tutorial.click(dialog.getByRole("button", { name: ui("settings:csvExports.dialog.save"), exact: true }));
      await page.getByRole("button", { name: deleteTemplateLabel }).waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("openCollection", async () => {
      await tutorial.goto(COLLECTIONS_PATH);
      await tutorial.click(page.getByRole("link", { name: DEMO_COLLECTION_NAME, exact: true }).first());
      await page.getByRole("button", { name: ui("cards:cardToolbar.moreActions") }).waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("selectCards", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("cards:cardToolbar.moreActions") }));
      const selectAllItem = menu.getByRole("menuitem", { name: ui("cards:cardToolbar.selectAll") });
      await selectAllItem.and(page.locator(":not([data-disabled])")).waitFor({ timeout: 30_000 });
      await tutorial.click(selectAllItem);
    });

    await tutorial.step("openExportMenu", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("cards:cardGrid.export"), exact: true }));
      await menu.waitFor();
    });

    await tutorial.step("customFormat", async () => {
      await tutorial.hover(menu.getByRole("menuitem", { name: DEMO_TEMPLATE_NAME, exact: true }), { zoomsIn: true });
      await tutorial.press("Escape");
      await tutorial.click(page.getByRole("button", { name: ui("cards:cardGrid.clear"), exact: true }));
    });

    await tutorial.step("deleteTemplate", async () => {
      await tutorial.goto(EXPORTS_SETTINGS_PATH);
      await tutorial.click(page.getByRole("button", { name: deleteTemplateLabel }));
      await tutorial.click(dialog.getByRole("button", { name: ui("common:actions.delete"), exact: true }));
      await page.getByRole("button", { name: deleteTemplateLabel }).waitFor({ state: "detached" });
      tutorial.zoomOut();
    });
  },
});
