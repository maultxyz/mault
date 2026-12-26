import type {
  BusinessOverviewCardCounts,
  BusinessOverviewTask,
  BusinessStageFact,
  BusinessStageHeadline,
  BusinessStageSummary,
} from "./interfaces/business-overview-tasks.interface";
import type { BusinessOverview, BusinessStage } from "./interfaces/business.interface";

export function businessOverviewTasks(
  overview: BusinessOverview,
  { priceUpdateCardCount, priceWarningCardCount }: BusinessOverviewCardCounts,
): BusinessOverviewTask[] {
  const { picks, reservations, listingReadiness, workflow } = overview;
  const tasks: BusinessOverviewTask[] = [
    { key: "readyForPickup", stage: "orders", count: reservations?.readyForPickup ?? 0 },
    { key: "readyToComplete", stage: "orders", count: picks.readyToCompleteCount },
    { key: "toPull", stage: "orders", count: reservations?.toPull ?? 0 },
    { key: "takeDown", stage: "listings", count: workflow?.takeDownCardCount ?? 0 },
    { key: "heldPrices", stage: "pricing", count: workflow?.pricing?.heldPriceCardCount ?? 0 },
    {
      key: "priceWarnings",
      stage: "pricing",
      count: workflow?.pricing?.priceWarningCardCount ?? priceWarningCardCount,
    },
    { key: "noPrice", stage: "pricing", count: workflow?.pricing?.noPriceCardCount ?? 0 },
    { key: "priceUpdates", stage: workflow ? "listings" : "pricing", count: priceUpdateCardCount },
    { key: "readyToList", stage: "listings", count: listingReadiness?.readyCardCount ?? 0 },
  ];
  return tasks.filter((task) => task.count > 0);
}

function stageSummary(facts: BusinessStageFact[], isKnown: boolean): BusinessStageSummary {
  const total = facts.reduce((sum, fact) => sum + fact.count, 0);
  return {
    total: isKnown || total > 0 ? total : null,
    facts: facts.filter((fact) => fact.count > 0),
  };
}

export function businessStageSummaries(
  overview: BusinessOverview,
  counts: BusinessOverviewCardCounts,
): Record<BusinessStage, BusinessStageSummary> {
  const { intake, picks, sales, listingReadiness, workflow } = overview;
  const tasks = businessOverviewTasks(overview, counts);
  const taskFacts = (stage: BusinessStage): BusinessStageFact[] =>
    tasks.filter((task) => task.stage === stage).map(({ key, count }) => ({ key, count }));
  const openIntake = stageSummary([{ key: "openIntakes", count: intake.openLotCount }], true);
  return {
    intake:
      intake.openLotCount > 0
        ? {
            total: openIntake.total,
            facts: [...openIntake.facts, { key: "openIntakeCards", count: intake.openCardCount }],
          }
        : openIntake,
    pricing: stageSummary(taskFacts("pricing"), !!workflow?.pricing),
    listings: stageSummary(taskFacts("listings"), !!workflow || !!listingReadiness),
    orders: stageSummary(
      [
        { key: "toPick", count: Math.max(0, picks.openPickCount - picks.readyToCompleteCount) },
        ...taskFacts("orders"),
      ],
      true,
    ),
    reports: { total: sales.cardCount, facts: [{ key: "sold", count: sales.cardCount }] },
  };
}

export function businessStageHeadline({ total, facts }: BusinessStageSummary): BusinessStageHeadline | null {
  if (!total) return null;
  return { count: total, label: facts.find(({ count }) => count === total)?.key ?? "waiting" };
}
