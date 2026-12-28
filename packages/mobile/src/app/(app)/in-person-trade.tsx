import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { router, useFocusEffect, useNavigation, usePreventRemove } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, Alert, View } from "react-native";
import {
  DEFAULT_CARD_CONDITION,
  IN_PERSON_TRADE_GIVEN_CARDS_MAX,
  IN_PERSON_TRADE_RECEIVED_CARDS_MAX,
  PRICE_SOURCE_FIELDS,
  formatPrice,
  formatPriceInCurrency,
  inPersonTradeBalance,
  inPersonTradeFormSchema,
  parseTradeOfferCashInput,
  type InPersonTradeCashDirection,
  type InPersonTradeFormValues,
  type InPersonTradeQuoteRequest, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { IconButton } from "@/components/ui/icon-button";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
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
import { billingQueryOptions } from "@/features/org/api/billing";
import { inPersonTradeQuoteQueryOptions, recordInPersonTrade } from "@/features/trade-offers/api/in-person-trades";
import { OfferedTradeCardDetailsSheet } from "@/features/trade-offers/components/offered-trade-card-details-sheet";
import { OfferedTradeCardRow } from "@/features/trade-offers/components/offered-trade-card-row";
import { TradeCardRow } from "@/features/trade-offers/components/trade-card-row";
import { TradeCatalogCardSearch } from "@/features/trade-offers/components/trade-catalog-card-search";
import { TradeGivenCardSearch } from "@/features/trade-offers/components/trade-given-card-search";
import { TradeGuestBalance } from "@/features/trade-offers/components/trade-guest-balance";
import { mergeReceivedTradeCards, takeInPersonScannedCards } from "@/features/trade-offers/lib/in-person-received-scans";
import { usePricing } from "@/hooks/use-pricing";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { IN_PERSON_RECEIVED_CARD_LIMITS, TRADE_SCAN_TARGET_IN_PERSON } from "@/lib/constants/trade";
import { COLLECTION_CARDS_QUERY_ROOT, TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import { translateFormErrorMessage } from "@/lib/form-validation";
import type { OfferedTradeCard } from "@/lib/interfaces/trade";
import type { InPersonGivenTradeCard } from "@/lib/interfaces/trade-offers";
import { privateTitleIcon } from "@/lib/private-title-icon";

export default function InPersonTradeScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const { source: orgPriceSource } = usePricing();
  const collections = useQuery(collectionsQueryOptions(orgId));
  const [given, setGiven] = useState<InPersonGivenTradeCard[]>([]);
  const [received, setReceived] = useState<OfferedTradeCard[]>([]);
  const billing = useQuery(billingQueryOptions(orgId));
  const canChooseLanguage = billing.data?.featureFlags?.tradeCardLanguages === true;
  const [receiveCollectionGuid, setReceiveCollectionGuid] = useState<string | null>(null);
  const [isCollectionSheetOpen, setIsCollectionSheetOpen] = useState(false);
  const [editingCardKey, setEditingCardKey] = useState<string | null>(null);
  const editingCard = received.find((card) => card.key === editingCardKey) ?? null;
  const hasRecordedRef = useRef(false);
  const receiveCollection = collections.data?.find((collection) => collection.guid === receiveCollectionGuid) ?? null;
  const form = useForm<InPersonTradeFormValues>({
    resolver: zodResolver(inPersonTradeFormSchema),
    defaultValues: { partnerName: "", partnerContact: "", note: "", cash: "", cashDirection: "received" },
  });
  const cashAmount = parseTradeOfferCashInput(form.watch("cash"));
  const cashDirection = form.watch("cashDirection");
  const quoteRequest = useMemo<InPersonTradeQuoteRequest>(
    () => ({
      givenScanIds: given.map((card) => card.scanId),
      ...(receiveCollectionGuid ? { receiveCollectionGuid } : {}),
      received: received.map((card) => ({
        cardId: card.cardId,
        quantity: card.quantity,
        condition: card.condition,
        isFoil: card.isFoil,
        ...(canChooseLanguage && card.language ? { language: card.language } : {}),
      })),
    }),
    [given, received, receiveCollectionGuid, canChooseLanguage],
  );
  const quote = useQuery(inPersonTradeQuoteQueryOptions(orgId, quoteRequest));
  const currentQuote = quote.isPlaceholderData ? undefined : quote.data;
  const priceSource = quote.data?.priceSource ?? orgPriceSource;
  const hasContent = given.length > 0 || received.length > 0 || cashAmount != null;
  const balance =
    quote.data && hasContent
      ? inPersonTradeBalance(quote.data, cashAmount == null ? null : { amount: cashAmount, direction: cashDirection })
      : null;
  const rowPriceLabel = (price: number | null | undefined) =>
    price === undefined ? undefined : price == null ? MISSING_PRICE_TEXT : formatPrice(price, priceSource);
  const rowPriceAccessibilityLabel = (price: number | null | undefined) =>
    price === null ? t("trade.noPrice") : undefined;

  const updateReceived = (key: string, patch: Partial<OfferedTradeCard>) =>
    setReceived((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  const announceCardLimit = useCallback(
    (limit: number) =>
      showToast({ message: t("tradeOffers.inPerson.cardLimitReached", { count: limit }), tone: "destructive" }),
    [showToast, t],
  );
  const receivedRef = useRef(received);
  receivedRef.current = received;

  useFocusEffect(
    useCallback(() => {
      const scannedCards = takeInPersonScannedCards();
      if (scannedCards.length === 0) return;
      const merged = mergeReceivedTradeCards(receivedRef.current, scannedCards, IN_PERSON_RECEIVED_CARD_LIMITS, () =>
        Crypto.randomUUID(),
      );
      setReceived(merged.cards);
      if (merged.droppedCount > 0) announceCardLimit(IN_PERSON_TRADE_RECEIVED_CARDS_MAX);
    }, [announceCardLimit]),
  );
  useEffect(() => () => void takeInPersonScannedCards(), []);

  const record = useMutation({
    mutationFn: ({ cash, ...values }: InPersonTradeFormValues) => {
      const parsedCash = parseTradeOfferCashInput(cash);
      return recordInPersonTrade({
        ...values,
        ...quoteRequest,
        ...(parsedCash != null ? { cashAmount: parsedCash } : {}),
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
      void queryClient.invalidateQueries({ queryKey: [COLLECTION_CARDS_QUERY_ROOT] });
      AccessibilityInfo.announceForAccessibility(t("tradeOffers.inPerson.recorded"));
      showToast({ message: t("tradeOffers.inPerson.recorded"), tone: "success" });
      hasRecordedRef.current = true;
      router.back();
    },
  });

  usePreventRemove((hasContent || form.formState.isDirty) && !record.isPending, ({ data }) => {
    if (hasRecordedRef.current) {
      navigation.dispatch(data.action);
      return;
    }
    Alert.alert(t("common.discardTitle"), t("tradeOffers.inPerson.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const receivedCount = received.reduce((sum, card) => sum + card.quantity, 0);
  const confirmRecord = (values: InPersonTradeFormValues) => {
    const summaryLines = [
      t("tradeOffers.inPerson.confirmCards", { give: given.length, get: receivedCount }),
      ...(cashAmount != null
        ? [
            t(
              cashDirection === "received"
                ? "tradeOffers.inPerson.confirmCashReceived"
                : "tradeOffers.inPerson.confirmCashGiven",
              { amount: formatPriceInCurrency(cashAmount, PRICE_SOURCE_FIELDS[priceSource].currency) },
            ),
          ]
        : []),
      t("tradeOffers.inPerson.confirmDescription"),
    ];
    Alert.alert(t("tradeOffers.inPerson.confirmTitle"), summaryLines.join("\n\n"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("tradeOffers.inPerson.record"), onPress: () => record.mutate(values) },
    ]);
  };

  const chooseReceiveCollection = (guid: string) => {
    setReceiveCollectionGuid(guid);
    setReceived([]);
  };

  return (
    <Screen
      header={<PageHeader title={t("tradeOffers.inPerson.title")} onBack={() => router.back()} />}
      footer={
        <>
          <AppText size="sm" accessibilityLiveRegion="polite">
            {hasContent ? t("tradeOffers.inPerson.readyHint") : t("tradeOffers.inPerson.emptyHint")}
          </AppText>
          <Button
            size="lg"
            icon="check"
            label={t("tradeOffers.inPerson.record")}
            disabled={!hasContent || (received.length > 0 && !receiveCollection)}
            loading={record.isPending}
            onPress={form.handleSubmit(confirmRecord)}
          />
        </>
      }
    >
      <AppText size="sm" tone="secondary">
        {t("tradeOffers.inPerson.description")}
      </AppText>
      {record.isError ? (
        <Callout tone="destructive" title={record.error.message || t("tradeOffers.inPerson.recordFailed")} />
      ) : null}

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.inPerson.detailsTitle")} />
        <Surface style={{ gap: SPACING.md }}>
          <Controller
            control={form.control}
            name="partnerName"
            render={({ field, fieldState }) => (
              <TextField
                label={t("tradeOffers.inPerson.partnerName")}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={form.control}
            name="partnerContact"
            render={({ field, fieldState }) => (
              <TextField
                label={t("tradeOffers.inPerson.partnerContact")}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                autoCapitalize="none"
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
          <Controller
            control={form.control}
            name="note"
            render={({ field, fieldState }) => (
              <TextField
                label={t("trade.noteLabel")}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                multiline
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
        </Surface>
      </View>

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.inPerson.giveTitle", { count: given.length })} />
        <AppText size="xs" tone="secondary">
          {t("tradeOffers.inPerson.giveDescription")}
        </AppText>
        <TradeGivenCardSearch
          selectedScanIds={given.map((card) => card.scanId)}
          onAdd={(card) => {
            if (given.length >= IN_PERSON_TRADE_GIVEN_CARDS_MAX) {
              announceCardLimit(IN_PERSON_TRADE_GIVEN_CARDS_MAX);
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
        <SectionHeader
          title={t("tradeOffers.inPerson.getTitle", { count: receivedCount })}
        />
        <AppText size="xs" tone="secondary">
          {t("tradeOffers.inPerson.getDescription")}
        </AppText>
        <SelectField
          label={t("tradeOffers.inPerson.receiveCollection")}
          value={receiveCollection?.name ?? null}
          placeholder={t("tradeOffers.inPerson.receiveCollectionPlaceholder")}
          onPress={() => setIsCollectionSheetOpen(true)}
        />
        {receiveCollection ? (
          <>
            <ListGroup>
              <ListRow
                icon="camera"
                title={t("tradeOffers.inPerson.scanReceived")}
                onPress={() =>
                  router.push({
                    pathname: "/trade/scan",
                    params: { target: TRADE_SCAN_TARGET_IN_PERSON, collectionGuid: receiveCollection.guid },
                  })
                }
              />
            </ListGroup>
            <TradeCatalogCardSearch
              key={receiveCollection.guid}
              collectionGuid={receiveCollection.guid}
              gameKey={receiveCollection.game?.key ?? ""}
              onAdd={(option) => {
                if (received.length >= IN_PERSON_TRADE_RECEIVED_CARDS_MAX) {
                  announceCardLimit(IN_PERSON_TRADE_RECEIVED_CARDS_MAX);
                  return false;
                }
                setReceived((current) => [
                  ...current,
                  { ...option, key: Crypto.randomUUID(), quantity: 1, condition: DEFAULT_CARD_CONDITION, isFoil: false },
                ]);
                return true;
              }}
            />
          </>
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
            {receiveCollection ? t("tradeOffers.inPerson.getEmpty") : t("tradeOffers.inPerson.pickCollectionFirst")}
          </AppText>
        )}
      </View>

      <View style={{ gap: SPACING.sm }}>
        <SectionHeader title={t("tradeOffers.inPerson.cashTitle")} />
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
                label={t("trade.cashLabel", { currency: PRICE_SOURCE_FIELDS[priceSource].currency })}
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                keyboardType="decimal-pad"
                placeholder="0.00"
                error={translateFormErrorMessage(t, fieldState.error?.message)}
              />
            )}
          />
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
        title={t("tradeOffers.inPerson.receiveCollection")}
        options={(collections.data ?? []).map((collection) => ({ value: collection.guid, label: collection.name, titleIcon: privateTitleIcon(collection, t) }))}
        selected={receiveCollectionGuid ? [receiveCollectionGuid] : []}
        onSelect={(guid) => {
          setIsCollectionSheetOpen(false);
          if (guid === receiveCollectionGuid) return;
          if (received.length === 0) {
            chooseReceiveCollection(guid);
            return;
          }
          Alert.alert(
            t("tradeOffers.inPerson.changeCollectionTitle"),
            t("tradeOffers.inPerson.changeCollectionDescription", { count: receivedCount }),
            [
              { text: t("common.cancel"), style: "cancel" },
              {
                text: t("tradeOffers.inPerson.changeCollectionConfirm"),
                style: "destructive",
                onPress: () => chooseReceiveCollection(guid),
              },
            ],
          );
        }}
        onClose={() => setIsCollectionSheetOpen(false)}
      />
      <OfferedTradeCardDetailsSheet
        card={editingCard}
        onToggleFoil={(card) => updateReceived(card.key, { isFoil: !card.isFoil })}
        onConditionChange={(card, condition) => updateReceived(card.key, { condition })}
        defaultLanguage={canChooseLanguage ? receiveCollection?.lang : undefined}
        onLanguageChange={(card, language) => updateReceived(card.key, { language })}
        onClose={() => setEditingCardKey(null)}
      />
    </Screen>
  );
}
