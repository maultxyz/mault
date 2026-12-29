import {
  AccessoryWidgetBackground,
  Button,
  Chart,
  Circle,
  HStack,
  Image,
  Link,
  RoundedRectangle,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHidden,
  accessibilityLabel,
  aspectRatio,
  background,
  buttonBorderShape,
  buttonStyle,
  clipShape,
  containerBackground,
  controlSize,
  font,
  foregroundStyle,
  frame,
  labelStyle,
  layoutPriority,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  opacity,
  padding,
  privacySensitive,
  resizable,
  shapes,
  tint,
  widgetAccentedRenderingMode,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import type { WidgetEnvironment } from "expo-widgets";
import type { ReactElement } from "react";
import type {
  CardReviewWidgetProps,
  CollectionValueWidgetProps,
  CollectionWidgetConfiguration,
  HomeWidgetProps,
  ScannerActivityWidgetProps,
  ScanTotalWidgetProps,
  ShopWidgetProps,
  TasksWidgetProps,
  WidgetBar,
  WidgetCard,
  WidgetCardListProps,
  WidgetChange,
  WidgetTask,
} from "@/lib/interfaces/widgets";

export const maultWidgetLayout = (
  props: HomeWidgetProps,
  environment: WidgetEnvironment<CollectionWidgetConfiguration | undefined>,
) => {
  "widget";
  const family = environment.widgetFamily;
  const isDark = environment.colorScheme === "dark";
  const isLarge = family === "systemLarge" || family === "systemExtraLarge";
  const isSmall = family === "systemSmall";
  const isFullColor = environment.widgetRenderingMode === undefined || environment.widgetRenderingMode === "fullColor";
  const isReady = props.status === "ready";
  const logoUri = isDark ? props.logo?.dark : props.logo?.light;

  const wellColor = (dark: string, light: string) => (isFullColor ? (isDark ? dark : light) : "clear");
  const ink = isDark ? "#e3e4e8" : "#1f2430";
  const soft = isDark ? "#a9aeb8" : "#565e6b";
  const accent = isDark ? "#8892ff" : "#4943cc";
  const well = wellColor("#2a2c33", "#eceef4");
  const quietBar = isDark ? "#454a76" : "#c3c7f5";
  const rising = isDark ? "#7bf1a8" : "#016630";
  const risingWell = wellColor("#0b3a20", "#dcfce7");
  const falling = isDark ? "#ffa2a2" : "#b10006";
  const fallingWell = wellColor("#4a1214", "#fee7e7");
  const urgent = isDark ? "#ffdf20" : "#894b00";
  const urgentWell = wellColor("#432004", "#fef3c7");

  const secondary = foregroundStyle({ type: "hierarchical", style: "secondary" });
  const fill = frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "topLeading" });
  const fillWidth = frame({ maxWidth: 10_000, alignment: "leading" });
  const lockScreenFill = frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "leading" });
  const clearBackground = containerBackground("clear", "widget");
  const brandBackground = containerBackground(
    {
      type: "linearGradient",
      colors: isDark ? ["#26274a", "#17181d", "#151619"] : ["#e4e5ff", "#f7f7fe", "#ffffff"],
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 0.75, y: 1 },
    },
    "widget",
  );

  type TextStyle = NonNullable<Parameters<typeof font>[0]["textStyle"]>;
  type FontWeight = NonNullable<Parameters<typeof font>[0]["weight"]>;
  const type = (textStyle: TextStyle, weight: FontWeight = "medium") => font({ textStyle, weight, design: "rounded" });
  const oneLine = [lineLimit(1), minimumScaleFactor(0.65)];

  const screen = (children: ReactElement | (ReactElement | null)[], url: string, spacing = 6) => (
    <VStack alignment="leading" spacing={spacing} modifiers={[brandBackground, widgetURL(url), fill]}>
      {children}
    </VStack>
  );

  const header = (title: string, trailing = "", pill: ReactElement | null = null) => (
    <HStack spacing={5} modifiers={[accessibilityElement("combine")]}>
      {logoUri ? (
        <Image
          uiImage={logoUri}
          modifiers={[resizable(), aspectRatio({ ratio: 1.61, contentMode: "fit" }), frame({ height: 11 }), accessibilityHidden()]}
        />
      ) : null}
      {title ? <Text modifiers={[type("caption", "semibold"), foregroundStyle(ink), ...oneLine]}>{title}</Text> : null}
      <Spacer minLength={0} />
      {trailing ? (
        <Text modifiers={[type("caption"), foregroundStyle(soft), monospacedDigit(), ...oneLine]}>{trailing}</Text>
      ) : null}
      {pill}
    </HStack>
  );

  const figure = (value: string, textStyle: TextStyle = "title") => (
    <Text
      modifiers={[
        type(textStyle, "bold"),
        foregroundStyle(ink),
        monospacedDigit(),
        lineLimit(1),
        minimumScaleFactor(0.5),
        privacySensitive(),
      ]}
    >
      {value}
    </Text>
  );

  const changePill = (direction: WidgetChange["direction"] | "", text: string) =>
    text && direction !== "none" && direction !== "" ? (
      <HStack
        spacing={3}
        modifiers={[
          padding({ horizontal: 6, vertical: 1 }),
          background(direction === "up" ? risingWell : direction === "down" ? fallingWell : well, shapes.capsule()),
          layoutPriority(1),
        ]}
      >
        <Image
          systemName={direction === "up" ? "arrow.up.right" : direction === "down" ? "arrow.down.right" : "equal"}
          size={9}
          color={direction === "up" ? rising : direction === "down" ? falling : soft}
          modifiers={[accessibilityHidden()]}
        />
        <Text
          modifiers={[
            type("caption", "semibold"),
            foregroundStyle(direction === "up" ? rising : direction === "down" ? falling : soft),
            monospacedDigit(),
            ...oneLine,
          ]}
        >
          {text.replace(/^[+\-\u2212]\s?/, "")}
        </Text>
      </HStack>
    ) : null;

  const changeLine = (change: WidgetChange) =>
    change.direction === "none" ? null : (
      <HStack spacing={5}>
        {changePill(change.direction, change.percent)}
        <Text modifiers={[type("caption"), foregroundStyle(soft), ...oneLine]}>{change.label}</Text>
      </HStack>
    );

  const cardArt = (imageUri: string, cornerRadius: number, size: { height?: number; width?: number } = {}) =>
    imageUri ? (
      <Image
        uiImage={imageUri}
        modifiers={[
          resizable(),
          widgetAccentedRenderingMode("fullColor"),
          aspectRatio({ ratio: 0.716, contentMode: "fit" }),
          clipShape("roundedRectangle", cornerRadius),
          ...(size.height || size.width ? [frame(size)] : []),
          accessibilityHidden(),
        ]}
      />
    ) : (
      <ZStack
        modifiers={[
          aspectRatio({ ratio: 0.716, contentMode: "fit" }),
          ...(size.height || size.width ? [frame(size)] : []),
          accessibilityHidden(),
        ]}
      >
        <RoundedRectangle cornerRadius={cornerRadius} modifiers={[foregroundStyle(well)]} />
        <Image systemName="photo" size={14} color={soft} />
      </ZStack>
    );

  const cardRow = (card: WidgetCard, artHeight: number) => (
    <Link key={card.scanId} destination={card.url} modifiers={[accessibilityLabel(card.accessibilityText)]}>
      <HStack spacing={9} modifiers={[fillWidth]}>
        {cardArt(card.imageUri, 4, { height: artHeight })}
        <VStack alignment="leading" spacing={1}>
          <Text modifiers={[type("footnote", "semibold"), foregroundStyle(ink), lineLimit(1)]}>{card.name}</Text>
          <Text modifiers={[type("caption2"), foregroundStyle(soft), lineLimit(1)]}>{card.detail}</Text>
        </VStack>
        <Spacer minLength={4} />
        <VStack alignment="trailing" spacing={2} modifiers={[layoutPriority(1)]}>
          <Text modifiers={[type("footnote", "semibold"), foregroundStyle(ink), monospacedDigit(), lineLimit(1), privacySensitive()]}>
            {card.price}
          </Text>
          {changePill(card.changeDirection, card.change)}
        </VStack>
      </HStack>
    </Link>
  );

  const bars = (values: WidgetBar[], height?: number) => {
    const highest = Math.max(...values.map((bar) => bar.value), 0);
    return values.length > 1 && highest > 0 ? (
      <Chart
        type="bar"
        data={values.map((bar, index) => ({
          x: String(index),
          y: Math.max(bar.value / highest, 0.05),
          color: bar.isLatest ? accent : quietBar,
        }))}
        showGrid={false}
        animate={false}
        barStyle={{ cornerRadius: 3 }}
        modifiers={[
          height ? frame({ maxWidth: 10_000, minHeight: height, maxHeight: height }) : frame({ maxWidth: 10_000, maxHeight: 10_000 }),
          accessibilityHidden(),
        ]}
      />
    ) : null;
  };

  const messageScreen = (title: string, headline: string, message: string, isDone = false) =>
    screen(
      [
        header(title),
        <Spacer key="space" minLength={0} />,
        isDone ? <Image key="done" systemName="checkmark.circle.fill" size={26} color={rising} modifiers={[accessibilityHidden()]} /> : null,
        headline ? (
          <Text key="headline" modifiers={[type("headline", "semibold"), foregroundStyle(ink), lineLimit(2), minimumScaleFactor(0.8)]}>
            {headline}
          </Text>
        ) : null,
        message ? (
          <Text key="message" modifiers={[type("footnote"), foregroundStyle(soft), lineLimit(4), minimumScaleFactor(0.8)]}>
            {message}
          </Text>
        ) : null,
      ],
      props.url,
      4,
    );

  const lockScreenRows = (url: string, title: string, headline: string, detail: string) => (
    <VStack alignment="leading" spacing={0} modifiers={[clearBackground, widgetURL(url), lockScreenFill, accessibilityElement("combine")]}>
      <Text modifiers={[type("caption", "semibold"), secondary, ...oneLine]}>{title}</Text>
      {headline ? (
        <Text modifiers={[type("headline", "bold"), monospacedDigit(), ...oneLine, privacySensitive()]}>{headline}</Text>
      ) : null}
      <Text modifiers={[type("caption"), monospacedDigit(), lineLimit(headline ? 1 : 3), minimumScaleFactor(0.75)]}>{detail}</Text>
    </VStack>
  );

  const lockScreenLine = (url: string, text: string) => <Text modifiers={[widgetURL(url), privacySensitive()]}>{text}</Text>;

  const lockScreenCircle = (url: string, symbol: WidgetTask["icon"] | "rectangle.stack.fill", value: string, label: string) => (
    <ZStack modifiers={[clearBackground, widgetURL(url), accessibilityElement("ignore"), accessibilityLabel(label)]}>
      <AccessoryWidgetBackground />
      <VStack spacing={0}>
        <Image systemName={symbol} size={13} />
        {value ? <Text modifiers={[type("title3", "bold"), monospacedDigit(), ...oneLine]}>{value}</Text> : null}
      </VStack>
    </ZStack>
  );

  const scopeOf = <Scope,>(scopes: Record<string, Scope>): Scope | undefined =>
    scopes[environment.configuration?.collection ?? "all"] ?? scopes.all;

  const collectionValueView = (value: CollectionValueWidgetProps) => {
    const scope = scopeOf(value.scopes);
    if (!scope) return messageScreen(value.title, "", value.message);
    const { change } = scope;
    const changeText = change.direction === "none" ? scope.cardCount : `${change.percent} ${change.label}`;

    if (family === "accessoryInline") {
      return lockScreenLine(scope.url, change.direction === "none" ? scope.totalValue : `${scope.totalValue} · ${change.percent}`);
    }
    if (family === "accessoryRectangular") return lockScreenRows(scope.url, scope.title, scope.totalValue, changeText);

    const points = scope.chartValues.map((y, x) => ({ x, y }));
    const chart = (bleed: number, height?: number) =>
      points.length > 1 ? (
        <ZStack
          modifiers={[
            height ? frame({ maxWidth: 10_000, minHeight: height, maxHeight: height }) : frame({ maxWidth: 10_000, maxHeight: 10_000 }),
            padding({ horizontal: -bleed, bottom: -bleed }),
            accessibilityHidden(),
          ]}
        >
          <Chart type="area" data={points} showGrid={false} animate={false} areaStyle={{ color: accent }} modifiers={[opacity(0.16)]} />
          <Chart type="line" data={points} showGrid={false} animate={false} lineStyle={{ color: accent, width: 2.5, pointSize: 0 }} />
        </ZStack>
      ) : null;
    const summary = (
      <VStack
        alignment="leading"
        spacing={3}
        modifiers={[accessibilityElement("ignore"), accessibilityLabel(scope.accessibilityText)]}
      >
        {figure(scope.totalValue, isLarge ? "largeTitle" : "title")}
        {change.direction === "none" ? (
          <Text modifiers={[type("caption"), foregroundStyle(soft), ...oneLine]}>{scope.cardCount}</Text>
        ) : (
          changeLine(change)
        )}
      </VStack>
    );

    if (isSmall) {
      return screen([header(scope.title), summary, chart(16) ?? <Spacer key="space" minLength={0} />], scope.url, 4);
    }

    if (isLarge) {
      return screen(
        [
          header(scope.title, scope.badge || scope.cardCount),
          <HStack key="summary" alignment="bottom">
            {summary}
            <Spacer minLength={0} />
            {scope.periodChange.direction === "none" ? null : (
              <VStack alignment="trailing" spacing={3} modifiers={[accessibilityElement("combine")]}>
                {changePill(scope.periodChange.direction, scope.periodChange.percent)}
                <Text modifiers={[type("caption"), foregroundStyle(soft), ...oneLine]}>{scope.periodChange.label}</Text>
              </VStack>
            )}
          </HStack>,
          chart(0),
          scope.cards.length > 0 ? (
            <Text key="cards-label" modifiers={[type("caption", "semibold"), foregroundStyle(soft), lineLimit(1), padding({ top: 2 })]}>
              {scope.cardsLabel}
            </Text>
          ) : null,
          ...scope.cards.map((card) => cardRow(card, 42)),
        ],
        scope.url,
        7,
      );
    }

    return screen(
      [
        header(scope.title, scope.badge || scope.cardCount),
        <HStack key="content" spacing={14} modifiers={[fill]}>
          <VStack alignment="leading" spacing={4} modifiers={[fill]}>
            {summary}
            {chart(0) ?? <Spacer minLength={0} />}
          </VStack>
          {scope.cards.length > 0 ? (
            <VStack alignment="leading" spacing={4} modifiers={[frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "leading" })]}>
              <Text modifiers={[type("caption2", "semibold"), foregroundStyle(soft), ...oneLine]}>{scope.cardsLabel}</Text>
              {scope.cards.slice(0, 2).map((card) => (
                <Link key={card.scanId} destination={card.url} modifiers={[accessibilityLabel(card.accessibilityText)]}>
                  <HStack spacing={7} modifiers={[fillWidth]}>
                    {cardArt(card.imageUri, 3, { height: 36 })}
                    <VStack alignment="leading" spacing={2}>
                      <Text modifiers={[type("caption", "semibold"), foregroundStyle(ink), lineLimit(1)]}>{card.name}</Text>
                      {changePill(card.changeDirection, card.change) ?? (
                        <Text modifiers={[type("caption"), foregroundStyle(soft), monospacedDigit(), ...oneLine, privacySensitive()]}>
                          {card.price}
                        </Text>
                      )}
                    </VStack>
                  </HStack>
                </Link>
              ))}
            </VStack>
          ) : null}
        </HStack>,
      ],
      scope.url,
    );
  };

  const priceMoversView = (value: WidgetCardListProps) => {
    const scope = scopeOf(value.scopes);
    const firstCard = scope?.cards[0];
    if (!scope || !firstCard) {
      return family === "accessoryRectangular"
        ? lockScreenRows(value.url, value.title, "", value.emptyMessage || value.message)
        : messageScreen(value.title, "", value.emptyMessage || value.message);
    }
    if (family === "accessoryRectangular") {
      return lockScreenRows(firstCard.url, value.title, firstCard.name, [firstCard.price, firstCard.change].filter(Boolean).join(" · "));
    }
    if (isLarge) return screen([header(value.title, scope.title), ...scope.cards.map((card) => cardRow(card, 50))], scope.url, 7);
    const moverTile = (card: WidgetCard) => (
      <VStack alignment="leading" spacing={4} modifiers={[fill, accessibilityElement("ignore"), accessibilityLabel(card.accessibilityText)]}>
        <HStack alignment="bottom" spacing={8} modifiers={[fill]}>
          {cardArt(card.imageUri, 5)}
          <VStack alignment="leading" spacing={3}>
            {changePill(card.changeDirection, card.change)}
            {figure(card.price, "headline")}
          </VStack>
        </HStack>
        <Text modifiers={[type("caption", "semibold"), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.8)]}>{card.name}</Text>
      </VStack>
    );
    if (isSmall) return screen([header(value.title), moverTile(firstCard)], firstCard.url);
    return screen(
      [
        header(value.title, scope.title),
        <HStack key="cards" spacing={14} alignment="top" modifiers={[fill]}>
          {scope.cards.slice(0, 2).map((card) => (
            <Link key={card.scanId} destination={card.url} modifiers={[accessibilityLabel(card.accessibilityText)]}>
              {moverTile(card)}
            </Link>
          ))}
        </HStack>,
      ],
      scope.url,
    );
  };

  const showcaseView = (value: WidgetCardListProps) => {
    const scope = scopeOf(value.scopes);
    const card = scope?.cards[0];
    if (!scope || !card) return messageScreen(value.title, "", value.emptyMessage || value.message);
    const art = card.largeImageUri || card.imageUri;
    const cardAccessibility = [accessibilityElement("ignore"), accessibilityLabel(card.accessibilityText)];

    if (isSmall) {
      return screen(
        <VStack alignment="leading" spacing={7} modifiers={[fill, ...cardAccessibility]}>
          <HStack spacing={9} alignment="top" modifiers={[fill]}>
            {cardArt(art, 5)}
            <Text modifiers={[type("caption", "semibold"), foregroundStyle(ink), lineLimit(4), minimumScaleFactor(0.75)]}>{card.name}</Text>
          </HStack>
          <HStack spacing={5} modifiers={[fillWidth]}>
            {figure(card.price, "headline")}
            <Spacer minLength={0} />
            {changePill(card.changeDirection, card.change)}
          </HStack>
        </VStack>,
        card.url,
      );
    }

    const details = (
      <VStack alignment="leading" spacing={isLarge ? 5 : 3} modifiers={[fill]}>
        {isLarge ? null : header(value.title)}
        <Spacer minLength={0} />
        <Text modifiers={[type(isLarge ? "title3" : "headline", "bold"), foregroundStyle(ink), lineLimit(isLarge ? 4 : 2), minimumScaleFactor(0.75)]}>
          {card.name}
        </Text>
        <Text modifiers={[type("caption"), foregroundStyle(soft), lineLimit(isLarge ? 3 : 1)]}>{card.detail}</Text>
        <HStack spacing={6}>
          {figure(card.price, isLarge ? "title2" : "title3")}
          {isLarge ? null : changePill(card.changeDirection, card.change)}
        </HStack>
        {isLarge ? changePill(card.changeDirection, card.change) : null}
        {card.changeSinceScan ? (
          <Text modifiers={[type("caption"), foregroundStyle(soft), monospacedDigit(), lineLimit(isLarge ? 3 : 1), minimumScaleFactor(0.75), privacySensitive()]}>
            {card.changeSinceScan}
          </Text>
        ) : null}
      </VStack>
    );
    if (isLarge) {
      return screen(
        [
          header(value.title, scope.title),
          <HStack key="card" spacing={14} modifiers={[fill, ...cardAccessibility]}>
            {cardArt(art, 11, { width: 200 })}
            {details}
          </HStack>,
        ],
        card.url,
        10,
      );
    }
    return screen(
      <HStack spacing={14} modifiers={[fill, ...cardAccessibility]}>
        {cardArt(art, 6)}
        {details}
      </HStack>,
      card.url,
    );
  };

  const reviewView = (review: CardReviewWidgetProps) => {
    const { queue, acceptedScanIds } = review;
    const currentScanId = queue[0];
    const card = review.cards.find(({ scanId }) => scanId === currentScanId);
    const remaining = Math.max(0, review.needsReviewCount - acceptedScanIds.length);
    const countText = `${remaining} ${review.countCaption}`;

    if (family === "accessoryInline") return lockScreenLine(review.url, countText);
    if (family === "accessoryRectangular") {
      return lockScreenRows(card?.url ?? review.url, review.title, remaining > 0 ? countText : review.doneTitle, card?.name ?? review.doneMessage);
    }
    if (!card) {
      return remaining === 0
        ? messageScreen(review.title, review.doneTitle, review.doneMessage, true)
        : messageScreen(review.title, countText, review.moreInAppMessage);
    }

    const acceptCard = () => ({ queue: queue.slice(1), acceptedScanIds: [...acceptedScanIds, card.scanId] });
    const reviewCardLater = () => ({ queue: [...queue.slice(1), card.scanId] });
    const cardAccessibility = [accessibilityElement("ignore"), accessibilityLabel(card.accessibilityText)];

    if (isSmall) {
      return screen(
        [
          header(countText),
          <HStack key="card" spacing={10} modifiers={[fill]}>
            {cardArt(card.imageUri, 5)}
            <VStack spacing={8} modifiers={[frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "center" })]}>
              <Button
                label={review.acceptLabel}
                systemImage="checkmark"
                onPress={acceptCard}
                modifiers={[labelStyle("iconOnly"), buttonStyle("borderedProminent"), buttonBorderShape("circle"), controlSize("regular"), tint("#5b5ee6")]}
              />
              <Button
                label={review.laterLabel}
                systemImage="clock"
                onPress={reviewCardLater}
                modifiers={[labelStyle("iconOnly"), buttonStyle("bordered"), buttonBorderShape("circle"), controlSize("regular"), tint(accent)]}
              />
            </VStack>
          </HStack>,
          <Text key="name" modifiers={[type("caption", "semibold"), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.8), ...cardAccessibility]}>
            {card.name}
          </Text>,
        ],
        card.url,
        5,
      );
    }

    return screen(
      <HStack spacing={14} modifiers={[fill]}>
        {cardArt(card.imageUri, 6)}
        <VStack alignment="leading" spacing={3} modifiers={[fill]}>
          {header(countText)}
          <Spacer minLength={0} />
          <VStack alignment="leading" spacing={2} modifiers={cardAccessibility}>
            <Text modifiers={[type("headline", "bold"), foregroundStyle(ink), lineLimit(2), minimumScaleFactor(0.75)]}>{card.name}</Text>
            <Text modifiers={[type("caption"), foregroundStyle(soft), lineLimit(1)]}>
              {[card.price, card.detail].filter(Boolean).join(" · ")}
            </Text>
          </VStack>
          <Spacer minLength={0} />
          <HStack spacing={8}>
            <Button
              label={review.acceptLabel}
              systemImage="checkmark"
              onPress={acceptCard}
              modifiers={[type("footnote", "semibold"), buttonStyle("borderedProminent"), buttonBorderShape("capsule"), controlSize("small"), tint("#5b5ee6")]}
            />
            <Button
              label={review.laterLabel}
              systemImage="clock"
              onPress={reviewCardLater}
              modifiers={[type("footnote", "semibold"), buttonStyle("bordered"), buttonBorderShape("capsule"), controlSize("small"), tint(accent)]}
            />
          </HStack>
        </VStack>
      </HStack>,
      card.url,
    );
  };

  const taskText = (task: WidgetTask | undefined) => (task ? `${task.label}: ${task.count}` : "");

  const taskRow = (task: WidgetTask, hasLink: boolean) => {
    const content = (
      <HStack spacing={7} modifiers={[fillWidth, accessibilityElement("ignore"), accessibilityLabel(taskText(task))]}>
        <ZStack modifiers={[frame({ width: 24, height: 24 })]}>
          <Circle modifiers={[foregroundStyle(task.isUrgent ? urgentWell : well)]} />
          <Image systemName={task.icon} size={11} color={task.isUrgent ? urgent : accent} />
        </ZStack>
        <Text modifiers={[type("caption"), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.75), fillWidth]}>{task.label}</Text>
        <Text modifiers={[type("subheadline", "bold"), foregroundStyle(ink), monospacedDigit(), lineLimit(1), layoutPriority(1), privacySensitive()]}>
          {task.count}
        </Text>
      </HStack>
    );
    return hasLink ? (
      <Link key={task.key} destination={task.url} modifiers={[accessibilityLabel(taskText(task))]}>
        {content}
      </Link>
    ) : (
      <VStack key={task.key}>{content}</VStack>
    );
  };

  const tasksView = (value: TasksWidgetProps) => {
    const { tasks } = value;
    const firstTask = tasks[0];

    if (family === "accessoryCircular") {
      return lockScreenCircle(firstTask?.url ?? value.url, firstTask?.icon ?? "checkmark.seal.fill", firstTask?.count ?? "", taskText(firstTask) || value.doneTitle);
    }
    if (family === "accessoryInline") return lockScreenLine(firstTask?.url ?? value.url, taskText(firstTask) || value.doneTitle);
    if (family === "accessoryRectangular") {
      return lockScreenRows(
        firstTask?.url ?? value.url,
        firstTask ? value.countLabel : value.title,
        taskText(firstTask) || value.doneTitle,
        firstTask ? tasks.slice(1, 3).map(taskText).join(" · ") : value.doneMessage,
      );
    }
    if (!firstTask) return messageScreen(value.title, value.doneTitle, value.doneMessage, true);
    if (isSmall) {
      return screen(
        [header(value.title), <Spacer key="space" minLength={0} />, ...tasks.slice(0, 3).map((task) => taskRow(task, false)), <Spacer key="end" minLength={0} />],
        tasks.length === 1 ? firstTask.url : value.url,
      );
    }
    const leftTasks = tasks.slice(0, 6).filter((_, index) => index % 2 === 0);
    const rightTasks = tasks.slice(0, 6).filter((_, index) => index % 2 === 1);
    return screen(
      [
        header(value.title, tasks.length > 6 ? value.countLabel : ""),
        <HStack key="tasks" spacing={18} alignment="top" modifiers={[fill]}>
          <VStack alignment="leading" spacing={8} modifiers={[fill]}>
            {leftTasks.map((task) => taskRow(task, true))}
          </VStack>
          {rightTasks.length > 0 ? (
            <VStack alignment="leading" spacing={8} modifiers={[fill]}>
              {rightTasks.map((task) => taskRow(task, true))}
            </VStack>
          ) : null}
        </HStack>,
      ],
      value.url,
      9,
    );
  };

  const shopView = (shop: ShopWidgetProps) => {
    if (family === "accessoryCircular") {
      return lockScreenCircle(shop.url, "shippingbox.fill", String(shop.cardsToPick), shop.cardsToPickLabel);
    }
    if (family === "accessoryInline") return lockScreenLine(shop.url, `${shop.figure} · ${shop.cardsToPickLabel}`);
    if (family === "accessoryRectangular") {
      return lockScreenRows(shop.url, shop.caption, [shop.figure, shop.change.percent].filter(Boolean).join("  "), shop.cardsToPickLabel);
    }
    const summary = (
      <VStack alignment="leading" spacing={2} modifiers={[accessibilityElement("ignore"), accessibilityLabel(shop.accessibilityText)]}>
        {figure(shop.figure, isSmall ? "title2" : "title")}
        <HStack spacing={6}>
          <Text modifiers={[type("caption"), foregroundStyle(soft), ...oneLine]}>{shop.caption}</Text>
          {isSmall ? null : changePill(shop.change.direction, shop.change.percent)}
        </HStack>
      </VStack>
    );
    const cardsToPick = shop.figures.find(({ key }) => key === "cardsToPick");
    if (isSmall) {
      return screen(
        [
          header("", "", changePill(shop.change.direction, shop.change.percent)),
          summary,
          bars(shop.bars) ?? <Spacer key="space" minLength={0} />,
          cardsToPick ? taskRow(cardsToPick, false) : null,
        ],
        shop.url,
      );
    }
    return screen(
      [
        header(shop.title),
        <HStack key="content" spacing={18} modifiers={[fill]}>
          <VStack alignment="leading" spacing={8} modifiers={[fill]}>
            {summary}
            {bars(shop.bars) ?? <Spacer minLength={0} />}
          </VStack>
          <VStack alignment="leading" spacing={8} modifiers={[fill]}>
            {shop.figures.map((row) => taskRow(row, true))}
          </VStack>
        </HStack>,
      ],
      shop.url,
    );
  };

  const scanningView = (scanning: ScannerActivityWidgetProps) => {
    const isScanning = scanning.activityState === "scanning";
    const note = scanning.alert || scanning.detail;

    if (family === "accessoryInline") return lockScreenLine(scanning.url, `${scanning.figure} ${scanning.figureCaption}`);
    if (family === "accessoryRectangular") {
      return lockScreenRows(scanning.url, scanning.headline || scanning.title, `${scanning.figure} ${scanning.figureCaption}`, note || scanning.weekLabel);
    }

    const status = isScanning ? (
      <HStack spacing={5} modifiers={[accessibilityElement("combine")]}>
        <Circle modifiers={[foregroundStyle(rising), frame({ width: 8, height: 8 }), accessibilityHidden()]} />
        <Text modifiers={[type("caption", "semibold"), foregroundStyle(rising), ...oneLine]}>{scanning.headline}</Text>
        <Spacer minLength={0} />
      </HStack>
    ) : (
      header(scanning.title)
    );
    const summary = (
      <VStack alignment="leading" spacing={0} modifiers={[accessibilityElement("combine")]}>
        {figure(scanning.figure, isSmall && isScanning ? "largeTitle" : "title")}
        <Text modifiers={[type("caption"), foregroundStyle(soft), monospacedDigit(), ...oneLine]}>{scanning.figureCaption}</Text>
      </VStack>
    );
    const noteLine = note ? (
      <HStack spacing={4} modifiers={[accessibilityElement("combine")]}>
        {scanning.alert ? (
          <Image systemName="exclamationmark.triangle.fill" size={11} color={urgent} modifiers={[accessibilityHidden()]} />
        ) : null}
        <Text
          modifiers={[
            type("caption", scanning.alert ? "semibold" : "medium"),
            foregroundStyle(scanning.alert ? urgent : soft),
            lineLimit(isSmall ? 2 : 1),
            minimumScaleFactor(0.8),
          ]}
        >
          {note}
        </Text>
      </HStack>
    ) : null;
    const weekBars = bars(scanning.bars);

    if (isSmall) {
      return screen(
        [
          status,
          isScanning ? <Spacer key="space" minLength={0} /> : null,
          summary,
          isScanning || scanning.alert ? <Spacer key="end" minLength={0} /> : (weekBars ?? <Spacer key="end" minLength={0} />),
          isScanning || scanning.alert || !weekBars ? (
            noteLine
          ) : (
            <Text key="week" modifiers={[type("caption"), foregroundStyle(soft), monospacedDigit(), ...oneLine]}>{scanning.weekLabel}</Text>
          ),
        ],
        scanning.url,
        5,
      );
    }

    return screen(
      [
        status,
        <HStack key="content" spacing={18} modifiers={[fill]}>
          <VStack alignment="leading" spacing={6} modifiers={[fill]}>
            {summary}
            {weekBars ?? <Spacer minLength={0} />}
            {noteLine}
          </VStack>
          {scanning.recentCards.length > 0 ? (
            <VStack alignment="leading" spacing={6} modifiers={[frame({ maxWidth: 10_000, maxHeight: 10_000, alignment: "leading" })]}>
              <Text modifiers={[type("caption", "semibold"), foregroundStyle(soft), ...oneLine]}>{scanning.recentCardsLabel}</Text>
              <HStack spacing={6} modifiers={[fillWidth]}>
                {scanning.recentCards.map((card) => (
                  <Link key={card.scanId} destination={card.url} modifiers={[accessibilityLabel(card.accessibilityText)]}>
                    {cardArt(card.imageUri, 4)}
                  </Link>
                ))}
              </HStack>
            </VStack>
          ) : null}
        </HStack>,
      ],
      scanning.url,
    );
  };

  const scanTotalView = (total: ScanTotalWidgetProps) => {
    if (family === "accessoryCircular") {
      return lockScreenCircle(total.url, "rectangle.stack.fill", total.figure, total.accessibilityText);
    }
    if (family === "accessoryInline") return lockScreenLine(total.url, total.inlineText);
    if (family === "accessoryRectangular") return lockScreenRows(total.url, total.title, total.figure, total.caption);
    return screen(
      [
        header(total.title),
        <Spacer key="space" minLength={0} />,
        <VStack
          key="summary"
          alignment="leading"
          spacing={0}
          modifiers={[accessibilityElement("ignore"), accessibilityLabel(total.accessibilityText)]}
        >
          {figure(total.figure, "largeTitle")}
          <Text modifiers={[type("caption"), foregroundStyle(soft), ...oneLine]}>{total.caption}</Text>
        </VStack>,
      ],
      total.url,
    );
  };

  if (isReady) {
    switch (props.kind) {
      case "collectionValue":
        return collectionValueView(props);
      case "priceMovers":
        return priceMoversView(props);
      case "showcase":
        return showcaseView(props);
      case "review":
        return reviewView(props);
      case "tasks":
        return tasksView(props);
      case "shop":
        return shopView(props);
      case "scanning":
        return scanningView(props);
      case "scanTotal":
        return scanTotalView(props);
    }
  }

  const { url, title, message } = props;
  if (family === "accessoryInline") return lockScreenLine(url, title);
  if (family === "accessoryCircular") return lockScreenCircle(url, "bell.fill", "", title);
  if (family === "accessoryRectangular") return lockScreenRows(url, title, "", message);
  return messageScreen(title, "", message);
};
