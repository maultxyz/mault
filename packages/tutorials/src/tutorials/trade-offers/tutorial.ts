import type { Page } from "playwright";
import { defineTutorial } from "../../lib/tutorial-sources";

const TRADES_PATH = "/app/trades";
const NEW_SHOP_CATALOG_PATH = "/app/orders/catalogs/new";
const SEEDED_OFFER_SENDER = /Alex Kim/;
const COLLECTIONS_PATH = "/app/collections";
const COLLECTIONS_API_PATH = "/api/collections";
const TRADE_LINKS_API_PATH = "/api/share-links/trade";
const DEMO_COLLECTION_NAME = "Magic singles";
const DEMO_TRADE_LINK_LABEL = "Trade night";

async function ensureLiveTradeLink(page: Page, openCollections: () => Promise<void>) {
  const collectionsResponsePromise = page.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === COLLECTIONS_API_PATH && response.request().method() === "GET" && response.ok(),
  );
  await openCollections();
  const collectionsResponse = await collectionsResponsePromise;
  const requestHeaders = await collectionsResponse.request().allHeaders();
  const headers = {
    authorization: requestHeaders["authorization"],
    "x-org-id": requestHeaders["x-org-id"],
  };
  const { origin } = new URL(collectionsResponse.url());
  const { data: collections } = (await collectionsResponse.json()) as { data: { guid: string; name: string }[] };
  const collection = collections.find(({ name }) => name === DEMO_COLLECTION_NAME);
  if (!collection) throw new Error(`The demo org has no "${DEMO_COLLECTION_NAME}" collection.`);

  const linksResponse = await page.request.get(`${origin}${TRADE_LINKS_API_PATH}`, { headers });
  if (!linksResponse.ok()) throw new Error(`Loading trade links failed: ${linksResponse.status()}`);
  const { data: links } = (await linksResponse.json()) as { data: { subjectGuid: string }[] };
  if (links.some(({ subjectGuid }) => subjectGuid === collection.guid)) return;

  const createResponse = await page.request.post(
    `${origin}${COLLECTIONS_API_PATH}/${collection.guid}/monitor-link`,
    { headers, data: { purpose: "trade", label: DEMO_TRADE_LINK_LABEL } },
  );
  const created = (await createResponse.json()) as { success: boolean; message?: string };
  if (!created.success) throw new Error(`Creating the demo trade link failed: ${created.message}`);
}

export default defineTutorial({
  startPath: TRADES_PATH,
  viewports: ["desktop", "mobile"],
  async prepare(tutorial) {
    await ensureLiveTradeLink(tutorial.page, () => tutorial.goto(COLLECTIONS_PATH));
    await tutorial.goto(TRADES_PATH);
  },
  async run(tutorial) {
    const { page, ui } = tutorial;
    const offerRow = page.getByRole(tutorial.isMobile ? "link" : "button", { name: SEEDED_OFFER_SENDER }).first();
    const offerActionButton = (label: string) =>
      page.getByRole("button", { name: new RegExp(`^${label}( \\S+)?$`) });
    const acceptButton = offerActionButton(ui("common:tradeOffers.accept"));
    const declineButton = offerActionButton(ui("common:tradeOffers.decline"));
    const confirmDialog = page.getByRole("dialog");

    await tutorial.step("inbox", async () => {
      await offerRow.waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("openOffer", async () => {
      await tutorial.click(offerRow);
    });

    await tutorial.step("balance", async () => {
      await acceptButton.waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("counter", async () => {
      await tutorial.hover(declineButton, { zoomsIn: false });
    });

    await tutorial.step("accept", async () => {
      await tutorial.click(acceptButton);
      await confirmDialog.getByText(ui("common:tradeOffers.acceptPickQuestion")).first().waitFor();
    });

    await tutorial.step("pickChoice", async () => {
      await tutorial.hover(confirmDialog.getByText(ui("common:tradeOffers.acceptPickYes")).first());
    });

    await tutorial.step("cancelAccept", async () => {
      await tutorial.click(confirmDialog.getByRole("button", { name: ui("common:actions.cancel") }));
      await confirmDialog.waitFor({ state: "hidden" });
    });

    await tutorial.step("tradeLinks", async () => {
      if (tutorial.isMobile) await tutorial.goto(TRADES_PATH);
      await tutorial.click(page.getByRole("button", { name: ui("common:tradeOffers.tradeLinks.button") }));
    });

    await tutorial.step("tradeLinkList", async () => {
      await page.getByRole("dialog").getByText(DEMO_COLLECTION_NAME).first().waitFor();
      tutorial.zoomOut();
    });

    await tutorial.step("catalogTrades", async () => {
      await tutorial.press("Escape");
      await tutorial.goto(NEW_SHOP_CATALOG_PATH);
      await tutorial.hover(page.getByRole("switch", { name: ui("business:shopCatalogs.acceptsTradeOffers") }));
    });
  },
});
