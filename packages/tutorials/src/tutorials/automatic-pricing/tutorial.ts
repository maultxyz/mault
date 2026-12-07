import { defineTutorial } from "../../lib/tutorial-sources";

const OVERVIEW_PATH = "/app/orders";
const PRICING_SELLING_PATH = "/app/orders/pricing?tab=selling";
const PRICE_LABELS_PATH = "/app/orders/labels";
const SCANNER_PAGE_PATH = "/app";
const DEMO_RULE_NAME = "Undercut singles";
const POWERTOOLS_EXPORT_LABEL = "TCG Powertools";

export default defineTutorial({
  startPath: OVERVIEW_PATH,
  viewports: ["desktop"],
  async run(tutorial) {
    const { page, ui } = tutorial;
    const dialog = page.getByRole("dialog");
    const menu = page.getByRole("menu");

    await tutorial.step("openSelling", async () => {
      await tutorial.click(page.getByRole("tab", { name: ui("business:views.pricing"), exact: true }).first());
      await tutorial.click(page.getByRole("button", { name: ui("business:pricingPage.tabs.selling"), exact: true }));
    });

    await tutorial.step("howItWorks", async () => {
      await tutorial.hover(page.getByRole("list", { name: ui("business:pricingRules.howItWorks.title") }), {
        zoomsIn: true,
      });
    });

    await tutorial.step("rulesList", async () => {
      await tutorial.hover(page.locator('[data-tour="pricing-rules-list"]'), { zoomsIn: true });
    });

    await tutorial.step("addRule", async () => {
      await tutorial.click(page.locator('[data-tour="pricing-rules-add"]'));
      await page.locator("#main-content h1").first().waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("pickTemplate", async () => {
      await tutorial.click(page.getByRole("radio", { name: ui("business:pricingRules.templates.undercut.name") }));
    });

    await tutorial.step("nameRule", async () => {
      const nameInput = page.getByLabel(ui("business:pricingRules.editor.name"), { exact: true });
      await nameInput.fill("");
      await tutorial.type(nameInput, DEMO_RULE_NAME);
    });

    await tutorial.step("chooseCards", async () => {
      await tutorial.click(page.getByRole("radio", { name: ui("business:pricingRules.editor.cards.some") }));
    });

    await tutorial.step("choosePrice", async () => {
      await tutorial.hover(page.getByLabel(ui("business:pricingRules.editor.price.startFrom")), { zoomsIn: true });
    });

    await tutorial.step("setLimits", async () => {
      await tutorial.hover(page.getByLabel(ui("business:pricingRules.editor.limits.floorInput")), {
        zoomsIn: true,
      });
    });

    await tutorial.step("readSummary", async () => {
      await tutorial.hover(page.getByLabel(ui("business:pricingRules.summary.heading")), { zoomsIn: true });
    });

    await tutorial.step("leaveEditor", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("business:pricingRules.editor.back") }));
    });

    await tutorial.step("discardDraft", async () => {
      await tutorial.click(dialog.getByRole("button", { name: ui("common:unsavedChanges.discardAndLeave") }));
      await page.locator('[data-tour="pricing-rules-list"]').waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("autoReprice", async () => {
      await tutorial.hover(page.locator('[data-tour="pricing-rules-auto-reprice"]'), { zoomsIn: true });
    });

    await tutorial.step("openChanges", async () => {
      await tutorial.click(page.getByRole("button", { name: ui("business:pricingPage.tabs.changes"), exact: true }));
      await page.getByRole("heading", { name: ui("business:reports.pricing.heading") }).waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("overviewChanges", async () => {
      await tutorial.goto(OVERVIEW_PATH);
      const recentChanges = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: ui("business:overview.priceChanges.heading") }) })
        .first();
      await tutorial.hover(recentChanges, { zoomsIn: true });
    });

    await tutorial.step("openLabels", async () => {
      await tutorial.goto(PRICE_LABELS_PATH);
      await page.locator("#main-content h1").first().waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("pickSource", async () => {
      await tutorial.click(page.locator("#price-label-source-item"));
    });

    await tutorial.step("chooseCollection", async () => {
      await tutorial.click(page.getByRole("option").first());
      tutorial.zoomOut();
    });

    await tutorial.step("posExport", async () => {
      const exportButton = page.getByRole("button", { name: ui("business:priceLabels.posExport.trigger") });
      await exportButton.and(page.locator(":enabled")).waitFor({ timeout: 30_000 });
      await tutorial.click(exportButton);
      await tutorial.hover(menu.getByRole("menuitem").first(), { zoomsIn: true });
      await tutorial.hover(menu.getByRole("menuitem").last(), { zoomsIn: true });
      await tutorial.press("Escape");
    });

    await tutorial.step("openCollectionMenu", async () => {
      await tutorial.goto(SCANNER_PAGE_PATH);
      await tutorial.click(page.getByRole("button", { name: ui("cards:cardToolbar.moreActions") }).first());
    });

    await tutorial.step("openExport", async () => {
      await tutorial.click(menu.getByRole("menuitem", { name: ui("cards:cardToolbar.export"), exact: true }));
    });

    await tutorial.step("skipRecap", async () => {
      const skipAll = dialog.getByRole("button", { name: ui("cards:sessionWrapped.skipAll") });
      if (await skipAll.isVisible()) await tutorial.click(skipAll);
    });

    await tutorial.step("openDownload", async () => {
      await tutorial.click(dialog.getByRole("button", { name: /^Download/ }));
    });

    await tutorial.step("powertoolsExport", async () => {
      await tutorial.hover(menu.getByRole("menuitem", { name: POWERTOOLS_EXPORT_LABEL, exact: true }), {
        zoomsIn: true,
      });
      await tutorial.press("Escape");
      await tutorial.press("Escape");
    });
  },
});
