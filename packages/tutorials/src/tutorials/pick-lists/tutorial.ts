import { defineTutorial } from "../../lib/tutorial-sources";

const PICKS_PAGE_PATH = "/app/orders/pick";
const ORDERS_WITH_PRODUCT_IDS = [
  "Order #,TCGplayer Id,Cardmarket Id,Quantity",
  "1001,1023,,1",
  "1001,282863,,2",
  "1002,,16367,1",
].join("\n");

export default defineTutorial({
  startPath: PICKS_PAGE_PATH,
  viewports: ["desktop", "mobile"],
  async run(tutorial) {
    const { page, ui } = tutorial;
    const unassignedPick = page
      .getByRole("button")
      .filter({ hasText: ui("business:orders.assignment.rowUnassigned") })
      .first();
    const assigneePicker = page.getByRole("combobox", { name: ui("business:orders.assignment.assignee") });
    const assignmentTitle = (key: string) =>
      page.getByText(ui(`business:orders.assignment.${key}`)).filter({ visible: true }).first();

    await tutorial.step("openPick", async () => {
      await tutorial.click(unassignedPick);
    });

    await tutorial.step("unassigned", async () => {
      await tutorial.hover(assignmentTitle("unassignedTitle"), { zoomsIn: true });
    });

    await tutorial.step("assignToMe", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("business:orders.assignment.assignToMe"), exact: true }));
      await assignmentTitle("mineTitle").waitFor();
    });

    await tutorial.step("assignee", async () => {
      await tutorial.click(assigneePicker);
      await page.getByRole("option").first().waitFor();
    });

    await tutorial.step("unassign", async () => {
      await tutorial.click(page.getByRole("option", { name: ui("business:orders.assignment.nobody"), exact: true }));
      await assignmentTitle("unassignedTitle").waitFor();
    });

    await tutorial.step("onlyMine", async () => {
      if (tutorial.isMobile) await tutorial.goto(PICKS_PAGE_PATH);
      await tutorial.hover(page.getByRole("switch", { name: ui("business:orders.assignment.onlyMine") }), {
        zoomsIn: true,
      });
    });

    await tutorial.step(tutorial.isMobile ? "newPickMobile" : "newPick", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("business:orders.importButton") }).first());
    });

    await tutorial.step("pasteOrders", async () => {
      await tutorial.type(page.getByLabel(ui("csvImport:pickImport.source.pasteLabel")), ORDERS_WITH_PRODUCT_IDS);
    });

    await tutorial.step("matchColumns", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("csvImport:pickImport.actions.next") }));
      await page.getByText(ui("csvImport:pickImport.fieldHints.tcgplayerId")).first().waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("productIds", async () => {
      await tutorial.hover(page.getByText(ui("csvImport:pickImport.fieldHints.tcgplayerId")), { zoomsIn: true });
    });
  },
});
