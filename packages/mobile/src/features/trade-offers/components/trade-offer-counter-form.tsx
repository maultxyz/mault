import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, View } from "react-native";
import {
  DEFAULT_CARD_CONDITION,
  MISSING_PRICE_TEXT,
  PRICE_SOURCE_FIELDS,
  TRADE_OFFER_OFFERED_CARDS_MAX,
  TRADE_OFFER_WANTED_CARDS_MAX,
  buildTradeOfferCounterRequest,
  formatPrice,
  formatPriceInCurrency,
  inPersonTradeBalance,
  parseTradeOfferCashInput,
  tradeOfferCounterFormSchema,
  tradeOfferCounterGivenCards,
  tradeOfferCounterReceivedCards,
  tradeOfferCounterRemovesWantedCardsWhenPicked,
  type InPersonTradeCashDirection,
  type TradeOfferAcceptChoice,
  type TradeOfferCounterFormValues,
  type TradeOfferQuoteRequest,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { OptionSheet } from "@/components/ui/option-sheet";
import { PageHeader } from "@/components/ui/page-header";
import { Screen } from "@/components/ui/screen";
import { SectionHeader } from "@/components/ui/section-header";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { TextField } from "@/components/ui/text-field";
import { useToast } from "@/components/ui/toast-provider";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { sendTradeOfferCounter, tradeOfferCounterQuoteQueryOptions } from "@/features/trade-offers/api/trade-offer-counters";
import { useTradeOfferAcceptMode } from "@/features/trade-offers/api/use-trade-offer-accept-mode";
import { OfferedTradeCardDetailsSheet } from "@/features/trade-offers/components/offered-trade-card-details-sheet";
import { OfferedTradeCardRow } from "@/features/trade-offers/components/offered-trade-card-row";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { TradeCatalogCardSearch } from "@/features/trade-offers/components/trade-catalog-card-search";
import { TradeGivenCardSearch } from "@/features/trade-offers/components/trade-given-card-search";
import { TradeGuestBalance } from "@/features/trade-offers/components/trade-guest-balance";
import { toOfferedCardInput } from "@/features/trade-offers/lib/trade-draft";
import { usePricing } from "@/hooks/use-pricing";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OfferedTradeCard } from "@/lib/interfaces/trade";
import type { InPersonGivenTradeCard, TradeOfferCounterFormProps } from "@/lib/interfaces/trade-offers";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function TradeOfferCounterForm({ offer }: TradeOfferCounterFormProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const { source: orgPriceSource } = usePricing();
  const collections = useQuery(collectionsQueryOptions(orgId));
  const acceptMode = useTradeOfferAcceptMode();
  const guestName = offer.guestName || t("tradeOffers.library.unnamedGuest");
  const [acceptChoice, setAcceptChoice] = useState<TradeOfferAcceptChoice>("pick");
  const [given, setGiven] = useState<InPersonGivenTradeCard[]>(() => tradeOfferCounterGivenCards(offer, t("trade.foil")));
  const [received, setReceived] = useState<OfferedTradeCard[]>(() =>
    tradeOfferCounterReceivedCards(offer).map(({ option, ...details }) => ({
      ...option,
      ...details,
      key: Crypto.randomUUID(),
    })),
  );
  const [editingCardKey, setEditingCardKey] = useState<string | null>(null);
  const editingCard = received.find((card) => card.key === editingCardKey) ?? null;
  const [isCollectionSheetOpen, setIsCollectionSheetOpen] = useState(false);
  const [chosenSearchCollectionGuid, setChosenSearchCollectionGuid] = useState<string | null>(null);
  const offerGameKey = offer.offered[0]?.gameKey ?? offer.wanted[0]?.gameKey ?? null;
  const searchCollection =
    collections.data?.find((collection) => collection.guid === chosenSearchCollectionGuid) ??
    collections.data?.find((collection) => collection.game?.key === offerGameKey) ??
    collections.data?.[0] ??
    null;
  const hasSentRef = useRef(false);
  const startingCash = offer.offeredCash?.amount ?? null;
  const form = useForm<TradeOfferCounterFormValues>({
    resolver: zodResolver(tradeOfferCounterFormSchema),
    defaultValues: {
      note: "",
      cash: startingCash == null ? "" : startingCash.toFixed(2),
      cashDirection: "received",
    },
  });
  const cashAmount = parseTradeOfferCashInput(form.watch("cash"));
  const cashDirection = form.watch("cashDirection");
  const quoteRequest = useMemo<TradeOfferQuoteRequest>(
    () => ({ wantedScanIds: given.map((card) => card.scanId), offered: received.map(toOfferedCardInput) }),
    [given, received],
  );
  const [startingRequestKey] = useState(() => JSON.stringify(quoteRequest));
  const quote = useQuery(tradeOfferCounterQuoteQueryOptions(orgId, quoteRequest));
  const currentQuote = quote.isPlaceholderData ? undefined : quote.data;
  const priceSource = quote.data?.priceSource ?? orgPriceSource;
  const cashCurrency = PRICE_SOURCE_FIELDS[priceSource].currency;
  const hasContent = given.length > 0 || received.length > 0 || cashAmount != null;
  const balance =
    quote.data && hasContent
      ? inPersonTradeBalance(quote.data, cashAmount == null ? null : { amount: cashAmount, direction: cashDirection })
      : null;
  const rowPriceLabel = (price: number | null | undefined) =>
    price === undefined ? undefined : price == null ? MISSING_PRICE_TEXT : formatPrice(price, priceSource);
  const rowPriceAccessibilityLabel = (price: number | null | undefined) =>
    price === null ? t("trade.noPrice") : undefined;
  const receivedCount = received.reduce((sum, card) => sum + card.quantity, 0);
  const updateReceived = (key: string, patch: Partial<OfferedTradeCard>) =>
    setReceived((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const announceCardLimit = (limit: number) =>
    showToast({ message: t("tradeOffers.inPerson.cardLimitReached", { count: limit }), tone: "destructive" });

  const send = useMutation({
    mutationFn: (values: TradeOfferCounterFormValues) =>
      sendTradeOfferCounter(
        offer.guid,
        buildTradeOfferCounterRequest({
          ...values,
          quote: quoteRequest,
          removeWantedCardsWhenPicked: tradeOfferCounterRemovesWantedCardsWhenPicked(acceptMode, acceptChoice),
          pickName: t("tradeOffers.pickName", { name: guestName }),
        }),
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      const message = t("tradeOffers.counter.sent", { name: guestName });
      AccessibilityInfo.announceForAccessibility(message);
      showToast({ message, tone: "success" });
      hasSentRef.current = true;
      router.back();
    },
    onError: (error) =>
      showToast({ message: error.message || t("tradeOffers.counter.sendFailed"), tone: "destructive" }),
  });

  const isDirty = form.formState.isDirty || JSON.stringify(quoteRequest) !== startingRequestKey;
  usePreventRemove(isDirty && !send.isPending, ({ data }) => {
    if (hasSentRef.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert(t("common.discardTitle"), t("tradeOffers.counter.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const confirmSend = (values: TradeOfferCounterFormValues) => {
    const summaryLines = [
      t("tradeOffers.inPerson.confirmCards", { give: given.length, get: receivedCount }),
      ...(cashAmount != null
        ? [
            t(
              cashDirection === "received"
                ? "tradeOffers.inPerson.confirmCashReceived"
                : "tradeOffers.inPerson.confirmCashGiven",
              { amount: formatPriceInCurrency(cashAmount, cashCurrency) },
            ),
          ]
        : []),
      t("tradeOffers.counter.confirmDescription", { name: guestName }),
    ];
    Alert.alert(t("tradeOffers.counter.confirmTitle"), summaryLines.join("\n\n"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("tradeOffers.counter.send"), onPress: () => send.mutate(values) },
    ]);
  };

  return (
    <Screen
      header={<PageHeader title={t("tradeOffers.counter.title", { name: guestName })} onBack={() => router.back()} />}
      footer={
        <>
          <AppText size="sm" accessibilityLiveRegion="polite">
            {hasContent
              ? t("tradeOffers.counter.readyHint", { name: guestName })
              : t("tradeOffers.counter.emptyHint")}
          </AppText>
          <Button
            size="lg"
            icon="send"
            label={t("tradeOffers.counter.send")}
            disabled={!hasContent}
            loading={send.isPending}
            onPress={form.handleSubmit(confirmSend)}
          />
        </>
      }
    >
      <AppText size="sm" tone="secondary">
        {t("tradeOffers.counter.description", { name: guestName })}
      </AppText>

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.inPerson.giveTitle", { count: given.length })} />
        <AppText size="xs" tone="secondary">
          {t("tradeOffers.inPerson.giveDescription")}
        </AppText>
        <TradeGivenCardSearch
          selectedScanIds={given.map((card) => card.scanId)}
          onAdd={(card) => {
            if (given.length >= TRADE_OFFER_WANTED_CARDS_MAX) {
              announceCardLimit(TRADE_OFFER_WANTED_CARDS_MAX);
              return false;
            }
            setGiven((current) => [...current, card]);
            return true;
          }}
        />
        {given.length > 0 ? (
          <ListGroup>
            {given.map((card, index) => (
              <TradeCardRow
                key={card.scanId}
                name={card.name}
                subtitle={card.subtitle}
                imageUrl={card.imageUrl}
                value={rowPriceLabel(currentQuote?.wantedPrices[index])}
                valueAccessibilityLabel={rowPriceAccessibilityLabel(currentQuote?.wantedPrices[index])}
                right={
                  <IconButton
                    icon="trash"
                    variant="plain"
                    accessibilityLabel={t("trade.removeCard", { name: card.name })}
                    onPress={() => setGiven((current) => current.filter((item) => item.scanId !== card.scanId))}
                  />
                }
              />
            ))}
          </ListGroup>
        ) : (
          <AppText size="xs" tone="secondary">
            {t("tradeOffers.inPerson.giveEmpty")}
          </AppText>
        )}
      </View>

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.inPerson.getTitle", { count: receivedCount })} />
        <AppText size="xs" tone="secondary">
          {t("tradeOffers.counter.getDescription", { name: guestName })}
        </AppText>
        <SelectField
          label={t("tradeOffers.counter.searchCollection")}
          value={searchCollection?.name ?? null}
          placeholder={t("tradeOffers.inPerson.receiveCollectionPlaceholder")}
          onPress={() => setIsCollectionSheetOpen(true)}
        />
        {searchCollection ? (
          <TradeCatalogCardSearch
            key={searchCollection.guid}
            collectionGuid={searchCollection.guid}
            gameKey={searchCollection.game?.key ?? ""}
            onAdd={(option) => {
              if (received.length >= TRADE_OFFER_OFFERED_CARDS_MAX) {
                announceCardLimit(TRADE_OFFER_OFFERED_CARDS_MAX);
                return false;
              }
              setReceived((current) => [
                ...current,
                { ...option, key: Crypto.randomUUID(), quantity: 1, condition: DEFAULT_CARD_CONDITION, isFoil: false },
              ]);
              return true;
            }}
          />
        ) : null}
        {received.length > 0 ? (
          <ListGroup>
            {received.map((card, index) => (
              <OfferedTradeCardRow
                key={card.key}
                card={card}
                value={rowPriceLabel(currentQuote?.offeredPrices[index])}
                valueAccessibilityLabel={rowPriceAccessibilityLabel(currentQuote?.offeredPrices[index])}
                onQuantityChange={(quantity) => updateReceived(card.key, { quantity })}
                onEditDetails={() => setEditingCardKey(card.key)}
                onRemove={() => setReceived((current) => current.filter((item) => item.key !== card.key))}
              />
            ))}
          </ListGroup>
        ) : (
          <AppText size="xs" tone="secondary">
            {t("tradeOffers.counter.getEmpty", { name: guestName })}
          </AppText>
        )}
      </View>

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.counter.termsTitle")} />
        <AppText size="xs" tone="secondary">
          {t("tradeOffers.counter.termsDescription", { name: guestName })}
        </AppText>
        <Surface style={{ gap: SPACING.md }}>
          <Controller
            control={form.control}
            name="cashDirection"
            render={({ field }) => (
              <SegmentedControl<InPersonTradeCashDirection>
                options={[
                  { value: "received", label: t("tradeOffers.inPerson.cashReceived") },
                  { value: "given", label: t("tradeOffers.inPerson.cashGiven") },
                ]}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={form.control}
            name="cash"
            render={({ field, fieldState }) => (
              <TextField
                label={t("trade.cashLabel", { currency: cashCurrency })}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                keyboardType="decimal-pad"
                placeholder="0.00"
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <TextField
                label={t("tradeOffers.counter.noteLabel", { name: guestName })}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                multiline
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
          {acceptMode === "askForPick" ? (
            <View style={{ gap: SPACING.xs }}>
              <AppText size="xs" weight="medium">
                {t("tradeOffers.counter.whenAccepted")}
              </AppText>
              <SegmentedControl<TradeOfferAcceptChoice>
                options={[
                  { value: "pick", label: t("tradeOffers.acceptPickYes") },
                  { value: "removeNow", label: t("tradeOffers.acceptPickNo") },
                ]}
                value={acceptChoice}
                onChange={setAcceptChoice}
              />
            </View>
          ) : null}
        </Surface>
      </View>

      {balance ? (
        <TradeGuestBalance
          balance={balance}
          priceSource={priceSource}
          isUpdating={quote.isPlaceholderData || quote.isFetching}
        />
      ) : null}

      <OptionSheet
        visible={isCollectionSheetOpen}
        title={t("tradeOffers.counter.searchCollection")}
        options={(collections.data ?? []).map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={searchCollection ? [searchCollection.guid] : []}
        onSelect={(guid) => {
          setIsCollectionSheetOpen(false);
          setChosenSearchCollectionGuid(guid);
        }}
        onClose={() => setIsCollectionSheetOpen(false)}
      />
      <OfferedTradeCardDetailsSheet
        card={editingCard}
        onToggleFoil={(card) => updateReceived(card.key, { isFoil: !card.isFoil })}
        onConditionChange={(card, condition) => updateReceived(card.key, { condition })}
        onClose={() => setEditingCardKey(null)}
      />
    </Screen>
  );
}
