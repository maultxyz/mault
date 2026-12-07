import type { Page } from "playwright";
import { defineTutorial } from "../../lib/tutorial-sources";
import type { TutorialContext } from "../../lib/interfaces/tutorial";

const RULES_PAGE_PATH = "/app/rules";
const SCANNER_PAGE_PATH = "/app";
const ROUTE_REASON_KEYS = [
  "rule",
  "override",
  "nextMatch",
  "overflowFull",
  "overflowCopyLimit",
  "copyLimit",
  "noRuleMatched",
  "lowMatch",
  "pickList",
  "autoAssign",
  "chaos",
  "alphabet",
  "repack",
  "scanOnly",
  "earlyRoute",
];
const PLACEHOLDER = "PLACEHOLDER";

function patternFromTemplate(template: string): string {
  return template
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .split(PLACEHOLDER)
    .join(".+");
}

function routeReasonPattern(tutorial: TutorialContext): RegExp {
  const values = { bin: PLACEHOLDER, from: PLACEHOLDER, name: PLACEHOLDER };
  const alternatives = ROUTE_REASON_KEYS.map((key) =>
    patternFromTemplate(tutorial.ui(`cards:routeReason.${key}`, values)),
  );
  return new RegExp(`^(${alternatives.join("|")})$`);
}

function sortedCardTiles(page: Page) {
  return page.locator('#main-content img[alt]:not([alt=""])');
}

export default defineTutorial({
  startPath: RULES_PAGE_PATH,
  viewports: ["desktop", "mobile"],
  async run(tutorial) {
    const { page, ui } = tutorial;

    if (tutorial.isMobile) {
      const binRows = page.locator("#main-content ul button");

      await tutorial.step("ruleListMobile", async () => {
        await binRows.first().waitFor();
        await tutorial.hover(binRows.first(), { zoomsIn: true });
      });

      await tutorial.step("openRule", async () => {
        await tutorial.click(binRows.first());
      });

      await tutorial.step("readRule", async () => {
        await page.locator("#main-content").getByText(ui("bins:binLabel", { number: 1 })).first().waitFor();
        tutorial.zoomOut();
      });

      await tutorial.step("preview", async () => {
        const preview = page.getByRole("region", { name: ui("bins:ruleBuilder.preview.title") });
        await preview.scrollIntoViewIfNeeded();
        await tutorial.hover(preview, { zoomsIn: true });
      });
      return;
    }

    const sidebar = page.locator('[data-tour="flow-sidebar"]');
    const question = page.locator('[data-tour="flow-question"]');
    const preview = page.getByRole("region", { name: ui("bins:ruleBuilder.preview.title") });

    await tutorial.step("ruleList", async () => {
      await sidebar.locator("ol button").first().waitFor();
      await tutorial.hover(sidebar.locator("ol"), { zoomsIn: true });
    });

    await tutorial.step("openRule", async () => {
      await tutorial.click(sidebar.locator("ol button").first());
    });

    await tutorial.step("readRule", async () => {
      await tutorial.hover(question.locator("section").first(), { zoomsIn: true });
    });

    await tutorial.step("addRequirement", async () => {
      await tutorial.click(question.getByRole("button", { name: ui("bins:ruleBuilder.flow.addAndTo") }));
    });

    await tutorial.step("pickDetail", async () => {
      const fieldPicker = page.getByRole("dialog").filter({ hasText: ui("bins:ruleBuilder.flow.pickDetail") });
      await tutorial.click(fieldPicker.locator("li button").first());
    });

    await tutorial.step("pickValue", async () => {
      const valuePicker = page
        .getByRole("dialog")
        .filter({ has: page.getByRole("button", { name: ui("bins:ruleBuilder.flow.done"), exact: true }) });
      await valuePicker.waitFor();
      const firstOption = valuePicker.getByRole("checkbox").first();
      if (await firstOption.isVisible()) await tutorial.click(firstOption);
      else await tutorial.type(valuePicker.getByRole("textbox").first(), "Dragon");
      await tutorial.click(valuePicker.getByRole("button", { name: ui("bins:ruleBuilder.flow.done"), exact: true }));
      tutorial.zoomOut();
    });

    await tutorial.step("preview", async () => {
      await preview.waitFor();
      await tutorial.hover(preview, { zoomsIn: true });
    });

    await tutorial.step("whyHere", async () => {
      const whyName = new RegExp(
        `^${patternFromTemplate(ui("bins:ruleBuilder.preview.why", { name: PLACEHOLDER }))}$`,
      );
      const example = preview.getByRole("button", { name: whyName }).first();
      if (await example.isVisible()) {
        await tutorial.hover(example, { zoomsIn: true });
        await tutorial.pause(1500);
      }
    });

    await tutorial.step("discard", async () => {
      await page.mouse.move(0, 0);
      const saveBar = page.getByRole("region", { name: ui("common:unsavedChanges.message") }).first();
      await tutorial.click(saveBar.getByRole("button", { name: ui("common:unsavedChanges.discard") }));
      await saveBar.waitFor({ state: "hidden" });
    });

    await tutorial.step("goToScanner", async () => {
      await tutorial.goto(SCANNER_PAGE_PATH);
      await sortedCardTiles(page).first().waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("openCard", async () => {
      await tutorial.click(sortedCardTiles(page).first());
    });

    await tutorial.step("routeReason", async () => {
      const reason = page.getByText(routeReasonPattern(tutorial)).first();
      await reason.waitFor();
      await reason.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await tutorial.hover(reason, { zoomsIn: true });
    });
  },
});
