import { TradeOfferProvider } from "@/features/trade-offers/components/trade-offer-provider";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import type { PublicCard } from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

function Offer() {
  const tradeOffer = useTradeOfferContext();
  if (!tradeOffer) return <p>no offer controls</p>;
  return (
    <button type="button" onClick={() => tradeOffer.toggleWanted({ scanId: "scan-1" } as PublicCard)}>
      {tradeOffer.wanted.length} wanted
    </button>
  );
}

it("keeps the chosen cards while the catalog shows reservations", () => {
  const page = (isActive: boolean) => (
    <TradeOfferProvider isActive={isActive} draftLinkToken={null} onOpenComposer={() => {}}>
      <Offer />
    </TradeOfferProvider>
  );
  const { rerender } = render(page(true));
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByText("1 wanted")).toBeInTheDocument();
  rerender(page(false));
  expect(screen.getByText("no offer controls")).toBeInTheDocument();
  rerender(page(true));
  expect(screen.getByText("1 wanted")).toBeInTheDocument();
});

it("keeps the chosen cards after a reload, and forgets them once the offer is empty", () => {
  sessionStorage.clear();
  const page = (
    <TradeOfferProvider isActive draftLinkToken="link-1" onOpenComposer={() => {}}>
      <Offer />
    </TradeOfferProvider>
  );
  const firstVisit = render(page);
  fireEvent.click(screen.getByRole("button"));
  firstVisit.unmount();
  const secondVisit = render(page);
  expect(screen.getByText("1 wanted")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button"));
  secondVisit.unmount();
  render(page);
  expect(screen.getByText("0 wanted")).toBeInTheDocument();
});
