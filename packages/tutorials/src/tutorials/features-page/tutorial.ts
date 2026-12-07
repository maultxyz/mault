import type { Locator } from "@playwright/test";
import { defineTutorial } from "../../lib/tutorial-sources";

const FIRST_GROUP_KEY = "sorting";

export default defineTutorial({
  startPath: "/features",
  viewports: ["desktop", "mobile"],
  async run(tutorial) {
    const { page, ui } = tutorial;
    const featureList = page.getByRole("navigation", { name: ui("features:sidebar.label") });
    const chaosGuide = page.locator("article#chaos");
    const stationsGuide = page.locator("article#stations");

    const openGuideFromList = async (guideTitle: string, captionKey: string, mobileCaptionKey: string) => {
      if (tutorial.isMobile) {
        await tutorial.step(mobileCaptionKey, async () => {
          const featureListButton = page.getByRole("button", { name: new RegExp(`^${ui("features:sidebar.current", { title: "" })}`) });
          await page.locator(`#group-${FIRST_GROUP_KEY}`).evaluate((groupHeading) => groupHeading.scrollIntoView({ block: "start" }));
          await tutorial.click(featureListButton);
        });
        return;
      }
      await tutorial.step(captionKey, async () => {
        await tutorial.click(featureList.getByRole("link", { name: guideTitle }));
      });
    };

    const pickGuideOnMobile = async (guideTitle: string) => {
      await tutorial.step("pickGuideMobile", async () => {
        await tutorial.click(featureList.getByRole("link", { name: guideTitle }));
      });
    };

    const waitForPlanLine = (guide: Locator) =>
      guide.getByRole("link", { name: ui("features:plans.comparePlans") }).waitFor();

    await tutorial.step("overview", async () => {
      await page.getByRole("heading", { level: 1, name: ui("features:hero.title") }).waitFor();
      tutorial.zoomOut();
    });

    const chaosTitle = ui("features:guides.chaos.title");
    await openGuideFromList(chaosTitle, "openGuide", "openGuideMobile");
    if (tutorial.isMobile) await pickGuideOnMobile(chaosTitle);

    await tutorial.step("readPlan", async () => {
      await waitForPlanLine(chaosGuide);
      await tutorial.hover(chaosGuide.getByText(ui("features:plans.comparePlans")).locator(".."));
    });

    await tutorial.step("readSteps", async () => {
      await tutorial.hover(chaosGuide.getByRole("heading", { name: ui("features:howToUse") }));
    });

    const stationsTitle = ui("features:guides.stations.title");
    await openGuideFromList(stationsTitle, "openLimitGuide", "openLimitGuideMobile");
    if (tutorial.isMobile) await pickGuideOnMobile(stationsTitle);

    await tutorial.step("readLimits", async () => {
      await waitForPlanLine(stationsGuide);
      await tutorial.hover(stationsGuide.getByText(ui("features:plans.limits.connectedSorters"), { exact: false }).first());
    });
  },
});
