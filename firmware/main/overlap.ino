// Overlapping routes (2.17.0+): {"route": {..., "overlap": true}}.
//
// A normal route blocks until its card has been pushed out. An overlapping one
// only blocks until the card has landed in its target module (and the next card
// was fed, with feedNext); the push or drop then runs in the background from
// tickOverlappedRoutes(), which waitMs() and loop() call. The next route can
// start meanwhile, and each one still gets its own final reply, tagged with its
// own seq, once its card is out.
//
// Two rules keep cards apart:
// - A card is only released once every module it falls through or lands in is
//   done with the previous card and closed again, so cards never overtake each
//   other.
// - Only one card falls at a time. The "fed" event and the command's return
//   wait for the landing (or its jam recovery), so no route can release a card
//   above one that hasn't arrived.
//
// Every servo start in here waits SERVO_STAGGER_MS after the last servo move
// anywhere: simultaneous starts browned out ESP32 boards.

#define OVERLAP_CLEAR_GRACE_MS MODULE_ONE_CLEAR_CLOSE_GRACE_MS
#define OVERLAP_FLAP_CLOSE_MS 200
#define OVERLAP_POLL_MS 2

void setOverlapPhase(int module, uint8_t phase) {
  overlappedRoutes[module - 1].phase = phase;
  overlappedRoutes[module - 1].phaseSince = millis();
}

bool overlappedRoutesActive() {
  for (int i = 0; i < MAX_MODULES; i++) {
    if (overlappedRoutes[i].phase != OVERLAP_IDLE) return true;
  }
  return false;
}

bool servoGapElapsed() {
  return millis() - lastServoMoveAt >= SERVO_STAGGER_MS;
}

void waitForServoGap() {
  while (!servoGapElapsed() && !emergencyStopped) waitMs(OVERLAP_POLL_MS);
}

// True once the module's sensor has read clear for OVERLAP_CLEAR_GRACE_MS, so
// the flap doesn't close on the card's trailing edge.
bool overlapCardHasLeft(int module, unsigned long& clearSince) {
  if (cardPresent(module)) {
    clearSince = 0;
    return false;
  }
  if (clearSince == 0) clearSince = millis() | 1;
  return (long)(millis() - clearSince) >= OVERLAP_CLEAR_GRACE_MS;
}

// A dropped servo write anywhere while this card was on its way fails it:
// overlapping routes share the servos, so the write can't be pinned on one.
void finishOverlappedRoute(int module, bool pushFailed) {
  OverlappedRoute& route = overlappedRoutes[module - 1];
  route.phase = OVERLAP_IDLE;
  SeqPrint tagged(*route.reply, route.hasSeq, route.seq);
  if (pushFailed) {
    printPushFailed(module, tagged);
  } else if (servoWritesDropped != route.droppedAtStart) {
    printServoWriteFailed(tagged);
  } else {
    printRoutedResponse(module, route.direction, route.feedNext, tagged);
  }
}

void abortOverlappedRoutes() {
  for (int i = 0; i < MAX_MODULES; i++) {
    OverlappedRoute& route = overlappedRoutes[i];
    if (route.phase == OVERLAP_IDLE) continue;
    route.phase = OVERLAP_IDLE;
    SeqPrint tagged(*route.reply, route.hasSeq, route.seq);
    tagged.println(F("{\"error\":\"stopped\"}"));
  }
}

// Moves at most one servo per call.
void tickOverlappedRoute(int module) {
  OverlappedRoute& route = overlappedRoutes[module - 1];
  ModuleConfig& c = moduleConfig[module - 1];
  unsigned long elapsed = millis() - route.phaseSince;

  switch (route.phase) {
    case OVERLAP_FALLING:
      if (cardPresent(module)) {
        setOverlapPhase(module, OVERLAP_SETTLING);
        return;
      }
      for (int m = 2; m < module && !route.seenBelowModuleOne; m++) {
        route.seenBelowModuleOne = cardPresent(m);
      }
      if (elapsed >= FIRST_ARRIVAL_WAIT_MS) setOverlapPhase(module, OVERLAP_LOST);
      return;

    case OVERLAP_SETTLING:
      if (elapsed >= (unsigned long)max(c.cardSettleDelay, 0)) {
        setOverlapPhase(module, OVERLAP_CLOSING_PATH);
      }
      return;

    // Module 1's own flap is closed by routeCardOverlapped().
    case OVERLAP_CLOSING_PATH:
      if (!servoGapElapsed()) return;
      if (route.nextPathModule < module) {
        int m = route.nextPathModule++;
        setServoPosition(getChannel(m, 0), moduleConfig[m - 1].bottomClosed);
        return;
      }
      route.pathClosedAt = millis();
      if (strcmp(route.direction, "bottom") == 0) {
        setServoPosition(getChannel(module, 0), c.bottomOpen);
        route.clearSince = 0;
        setOverlapPhase(module, OVERLAP_DROPPING);
      } else {
        setServoPosition(getChannel(module, 1), c.paddleOpen);
        setOverlapPhase(module, OVERLAP_LOWERING_PADDLE);
      }
      return;

    case OVERLAP_DROPPING:
      if (elapsed < DELAY_PUSH && !overlapCardHasLeft(module, route.clearSince)) return;
      if (!servoGapElapsed()) return;
      setServoPosition(getChannel(module, 0), c.bottomClosed);
      setOverlapPhase(module, OVERLAP_CLOSING);
      return;

    case OVERLAP_LOWERING_PADDLE:
      if (elapsed < (unsigned long)max(c.paddleOpenDelay, 0) || !servoGapElapsed()) return;
      setServoPosition(getChannel(module, 2),
                       strcmp(route.direction, "left") == 0 ? c.pusherLeft : c.pusherRight);
      route.pusherFiredAt = millis();
      setOverlapPhase(module, OVERLAP_PUSHING);
      return;

    case OVERLAP_PUSHING:
      if (elapsed < (unsigned long)max(c.pusherHoldDuration, 0) || !servoGapElapsed()) return;
      setServoPosition(getChannel(module, 2), c.pusherNeutral);
      setOverlapPhase(module, OVERLAP_RAISING_PADDLE);
      return;

    case OVERLAP_RAISING_PADDLE:
      if (millis() - route.pusherFiredAt < (unsigned long)max(c.paddleCloseDelay, 0) ||
          !servoGapElapsed()) {
        return;
      }
      setServoPosition(getChannel(module, 1), c.paddleClosed);
      setOverlapPhase(module, OVERLAP_CLOSING);
      return;

    // A slow feed can outlast the push. The "fed" event always goes out before
    // the final reply, so the reply waits for it. A side push still seen in
    // the module after PUSH_CLEAR_WAIT_MS gets one more push, like
    // routeCard(). No other card can enter this module before it's idle.
    case OVERLAP_CLOSING:
      if (elapsed < OVERLAP_FLAP_CLOSE_MS || route.isFeeding) return;
      if (strcmp(route.direction, "bottom") != 0 && cardPresent(module)) {
        if (elapsed < OVERLAP_FLAP_CLOSE_MS + PUSH_CLEAR_WAIT_MS) return;
        if (route.pushRetried) {
          finishOverlappedRoute(module, true);
          return;
        }
        if (!servoGapElapsed()) return;
        route.pushRetried = true;
        setServoPosition(getChannel(module, 1), c.paddleOpen);
        setOverlapPhase(module, OVERLAP_LOWERING_PADDLE);
        return;
      }
      finishOverlappedRoute(module, false);
      return;
  }
}

void tickOverlappedRoutes() {
  static bool ticking = false;
  if (ticking || emergencyStopped) return;
  ticking = true;
  for (int m = 1; m <= MAX_MODULES; m++) {
    if (overlappedRoutes[m - 1].phase != OVERLAP_IDLE) tickOverlappedRoute(m);
  }
  ticking = false;
}

void finishAllOverlappedRoutes() {
  while (overlappedRoutesActive() && !emergencyStopped) waitMs(OVERLAP_POLL_MS);
}

// A card for targetModule needs every module down to it: one still pushing or
// dropping at or above the target blocks it, and one below it blocks it only
// until the flaps that card fell through have closed again.
bool overlapPathIsFree(int targetModule) {
  for (int m = 1; m <= MAX_MODULES; m++) {
    OverlappedRoute& route = overlappedRoutes[m - 1];
    if (route.phase == OVERLAP_IDLE) continue;
    if (m <= targetModule || route.phase <= OVERLAP_CLOSING_PATH) return false;
    if (millis() - route.pathClosedAt < OVERLAP_FLAP_CLOSE_MS) return false;
  }
  return true;
}

// Blocks until the card for targetModule has landed, running the jam recovery
// if it doesn't. Once module 1 is closed (and may hold the next card) the
// recovery leaves it alone. Returns 0, or the module the card is caught in.
int waitForOverlapLanding(int targetModule, int firstRecoverableModule) {
  OverlappedRoute& route = overlappedRoutes[targetModule - 1];
  while (route.phase == OVERLAP_FALLING && !emergencyStopped) waitMs(OVERLAP_POLL_MS);
  if (route.phase != OVERLAP_LOST) return 0;
  int stuckModule = recoverCardFallingTo(targetModule, firstRecoverableModule);
  if (stuckModule == 0 && !emergencyStopped) setOverlapPhase(targetModule, OVERLAP_SETTLING);
  return stuckModule;
}

void failOverlappedRoute(int targetModule, int stuckModule, Print& reply) {
  overlappedRoutes[targetModule - 1].phase = OVERLAP_IDLE;
  finishAllOverlappedRoutes();
  reply.print(F("{\"error\":\"timeout: no card detected at module "));
  reply.print(stuckModule + 1);
  reply.println(F("\"}"));
  setAllNeutral();
}

void routeCardOverlapped(int targetModule, const char* direction, bool feedNext,
                         Print& reply) {
  while (!overlapPathIsFree(targetModule) && !emergencyStopped) waitMs(OVERLAP_POLL_MS);
  // Both can reset every servo, so they only run with nothing else moving.
  if (!overlappedRoutesActive()) ensureServoDriver();
  if (!cardPresent(1)) {
    finishAllOverlappedRoutes();
    if (!feedNextCard(reply)) return;
  }
  for (int m = 2; m <= targetModule; m++) {
    if (!cardPresent(m)) continue;
    finishAllOverlappedRoutes();
    reply.print(F("{\"error\":\"module "));
    reply.print(m);
    reply.println(F(" still holds a card - remove it before continuing\"}"));
    return;
  }
  if (emergencyStopped) return;

  OverlappedRoute& route = overlappedRoutes[targetModule - 1];
  route.reply = commandTransport;
  route.hasSeq = commandHasSeq;
  route.seq = commandSeq;
  strncpy(route.direction, direction, sizeof(route.direction) - 1);
  route.direction[sizeof(route.direction) - 1] = '\0';
  route.feedNext = feedNext;
  route.isFeeding = feedNext;
  route.seenBelowModuleOne = false;
  route.nextPathModule = 2;
  route.clearSince = 0;
  route.pushRetried = false;
  route.droppedAtStart = servoWritesDropped;

  if (targetModule == 1) {
    setOverlapPhase(1, OVERLAP_CLOSING_PATH);
    return;
  }

  for (int m = 1; m < targetModule; m++) {
    waitForServoGap();
    setServoPosition(getChannel(m, 0), moduleConfig[m - 1].bottomOpen);
  }
  setOverlapPhase(targetModule, OVERLAP_FALLING);

  // Module 1 only closes once a lower sensor has seen the card: a card caught
  // between modules 1 and 2, where no sensor sees it, would otherwise be shut
  // in under the next one.
  unsigned long clearSince = 0;
  while (route.phase == OVERLAP_FALLING && !emergencyStopped) {
    if (overlapCardHasLeft(1, clearSince) && route.seenBelowModuleOne) break;
    waitMs(OVERLAP_POLL_MS);
  }
  if (route.phase == OVERLAP_LOST) {
    int stuckModule = waitForOverlapLanding(targetModule, 1);
    if (stuckModule != 0) {
      failOverlappedRoute(targetModule, stuckModule, reply);
      return;
    }
  }
  unsigned long landedAt = millis();
  while (!overlapCardHasLeft(1, clearSince) && millis() - landedAt < IR_TIMEOUT_MS &&
         !emergencyStopped) {
    waitMs(OVERLAP_POLL_MS);
  }
  waitForServoGap();
  setServoPosition(getChannel(1, 0), moduleConfig[0].bottomClosed);

  FeedResult feedResult = FEED_DETECTED;
  if (feedNext) {
    waitMs(OVERLAP_FLAP_CLOSE_MS);
    feedResult = runFeeder();
    if (feedResult != FEED_DETECTED) stopFeeder();
  }
  int stuckModule = waitForOverlapLanding(targetModule, 2);
  if (emergencyStopped) return;
  if (feedNext) printFedEvent(feedResult, reply);
  route.isFeeding = false;
  if (stuckModule != 0) failOverlappedRoute(targetModule, stuckModule, reply);
}
