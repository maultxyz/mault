import type { BulkJobLabel, PushNotificationLocale } from "@magic-vault/shared";
import type { PushMessageTable } from "../interfaces/push-notifications";

export const EXPO_PUSH_SEND_URL = "https://exp.host/--/api/v2/push/send";
export const EXPO_PUSH_MESSAGES_PER_REQUEST = 100;
export const EXPO_PUSH_REQUEST_TIMEOUT_MS = 15_000;
export const EXPO_PUSH_DEVICE_NOT_REGISTERED_ERROR = "DeviceNotRegistered";

export const PUSH_NOTIFICATION_RESERVATIONS_PATH = "/buy-and-sell?view=reservations";
export const PUSH_NOTIFICATION_SORTER_ALERTS_PATH = "/machines";
export const PUSH_NOTIFICATION_RECEIVED_TRADE_OFFER_PATH_PREFIX = "/trade-offer/";
export const PUSH_NOTIFICATION_SENT_TRADE_OFFER_PATH_PREFIX = "/sent-trade-offer/";
export const PUSH_NOTIFICATION_PICK_PATH_PREFIX = "/business/order/";
export const PUSH_NOTIFICATION_PRICE_CHANGES_PATH = "/business/pricing?tab=changes";

export const PUSH_NOTIFICATION_PRICE_WARNINGS_PATH = "/business/pricing?tab=changes&attention=1";

export const PUSH_NOTIFICATION_INTAKE_LOT_PATH_PREFIX = "/business/intake/";
export const PUSH_NOTIFICATION_COLLECTION_PATH_PREFIX = "/collection/";
export const PUSH_NOTIFICATION_STORAGE_LOCATION_PATH_PREFIX = "/storage/";
export const PUSH_NOTIFICATION_HOME_PATH = "/";

export const BULK_JOB_PUSH_TASKS: Record<PushNotificationLocale, Record<BulkJobLabel, string>> = {
  en: {
    intakeAccept: "Finishing an intake",
    intakeTransfer: "Moving an intake",
    intakeCancel: "Cancelling an intake",
    condition: "Changing condition",
    foil: "Changing finish",
    tags: "Updating tags",
    move: "Moving cards",
    acceptReview: "Accepting reviews",
    remove: "Removing cards",
    collectionToLocation: "Storing a collection",
    cardsToLocation: "Storing cards",
    cardsFromLocation: "Taking cards out of storage",
    moveByRules: "Moving cards by rules",
    csvImport: "Importing cards",
    reprice: "Repricing",
    repriceUndo: "Undoing a reprice",
    scanPhotoZip: "Making a photo ZIP",
    sandboxCopy: "Copying an organization",
    sandboxDelete: "Deleting a sandbox",
  },
  de: {
    intakeAccept: "Wareneingang abschließen",
    intakeTransfer: "Wareneingang verschieben",
    intakeCancel: "Wareneingang stornieren",
    condition: "Zustand ändern",
    foil: "Ausführung ändern",
    tags: "Markierungen aktualisieren",
    move: "Karten verschieben",
    acceptReview: "Prüfungen übernehmen",
    remove: "Karten entfernen",
    collectionToLocation: "Sammlung einlagern",
    cardsToLocation: "Karten einlagern",
    cardsFromLocation: "Karten auslagern",
    moveByRules: "Karten nach Regeln verschieben",
    csvImport: "Karten importieren",
    reprice: "Neubepreisung",
    repriceUndo: "Neubepreisung rückgängig machen",
    scanPhotoZip: "Foto-ZIP erstellen",
    sandboxCopy: "Organisation kopieren",
    sandboxDelete: "Sandbox löschen",
  },
  fr: {
    intakeAccept: "Finalisation d'une entrée de stock",
    intakeTransfer: "Déplacement d'une entrée de stock",
    intakeCancel: "Annulation d'une entrée de stock",
    condition: "Modification de l'état",
    foil: "Modification de la finition",
    tags: "Mise à jour des étiquettes",
    move: "Déplacement de cartes",
    acceptReview: "Acceptation des vérifications",
    remove: "Retrait de cartes",
    collectionToLocation: "Rangement d'une collection",
    cardsToLocation: "Rangement de cartes",
    cardsFromLocation: "Sortie de cartes du rangement",
    moveByRules: "Déplacement de cartes selon des règles",
    csvImport: "Importation de cartes",
    reprice: "Recalcul des prix",
    repriceUndo: "Annulation d'un recalcul des prix",
    scanPhotoZip: "Création d'un ZIP de photos",
    sandboxCopy: "Copie d'une organisation",
    sandboxDelete: "Suppression d'un bac à sable",
  },
};

export const PUSH_NOTIFICATION_MESSAGES: PushMessageTable = {
  en: {
    tradeOfferReceived: {
      title: "New trade offer",
      body: "{guestName} sent you a trade offer.",
    },
    tradeOfferCountered: {
      title: "Counter offer",
      body: "{orgName} sent you a counter offer. Open it to accept or decline.",
    },
    tradeOfferDeclined: {
      title: "Trade offer declined",
      body: "{orgName} declined your trade offer.",
    },
    reservationRequested: {
      title: "New reservation",
      body: "{guestName} reserved {cardCount} cards.",
      bodyForOne: "{guestName} reserved 1 card.",
    },
    marketplaceSale: {
      title: "New Mana Pool sale",
      body: "{orderName} is ready to pick.",
    },
    sorterAlert: {
      title: "Sorter alert",
      body: "{details}",
    },
    autoRepriced: {
      title: "Prices updated",
      body: "Automatic repricing changed {cardCount} sell prices.",
      bodyForOne: "Automatic repricing changed 1 sell price.",
    },
    priceWarnings: {
      title: "Price warning",
      body: "{cardCount} cards changed in price by more than your limit.",
      bodyForOne: "1 card changed in price by more than your limit.",
    },
    bulkJobFinished: {
      title: "Background task finished",
      body: "{task}: {cardCount} cards.",
      bodyForOne: "{task}: 1 card.",
    },
    bulkJobFailed: {
      title: "Background task stopped",
      body: "{task} stopped before it was done. Open Mault to try again.",
    },
  },
  de: {
    tradeOfferReceived: {
      title: "Neues Tauschangebot",
      body: "{guestName} hat dir ein Tauschangebot geschickt.",
    },
    tradeOfferCountered: {
      title: "Gegenangebot",
      body: "{orgName} hat dir ein Gegenangebot geschickt. Öffne es, um es anzunehmen oder abzulehnen.",
    },
    tradeOfferDeclined: {
      title: "Tauschangebot abgelehnt",
      body: "{orgName} hat dein Tauschangebot abgelehnt.",
    },
    reservationRequested: {
      title: "Neue Reservierung",
      body: "{guestName} hat {cardCount} Karten reserviert.",
      bodyForOne: "{guestName} hat 1 Karte reserviert.",
    },
    marketplaceSale: {
      title: "Neuer Verkauf auf Mana Pool",
      body: "{orderName} ist bereit zum Picken.",
    },
    sorterAlert: {
      title: "Sortierer-Warnung",
      body: "{details}",
    },
    autoRepriced: {
      title: "Preise aktualisiert",
      body: "Die automatische Neubepreisung hat {cardCount} Verkaufspreise geändert.",
      bodyForOne: "Die automatische Neubepreisung hat 1 Verkaufspreis geändert.",
    },
    priceWarnings: {
      title: "Preiswarnung",
      body: "Der Preis von {cardCount} Karten hat sich stärker geändert als dein Grenzwert.",
      bodyForOne: "Der Preis von 1 Karte hat sich stärker geändert als dein Grenzwert.",
    },
    bulkJobFinished: {
      title: "Hintergrundaufgabe fertig",
      body: "{task}: {cardCount} Karten.",
      bodyForOne: "{task}: 1 Karte.",
    },
    bulkJobFailed: {
      title: "Hintergrundaufgabe angehalten",
      body: "{task}: vorzeitig angehalten. Öffne Mault, um es erneut zu versuchen.",
    },
  },
  fr: {
    tradeOfferReceived: {
      title: "Nouvelle offre d'échange",
      body: "{guestName} vous a envoyé une offre d'échange.",
    },
    tradeOfferCountered: {
      title: "Contre-offre",
      body: "{orgName} vous a envoyé une contre-offre. Ouvrez-la pour l'accepter ou la refuser.",
    },
    tradeOfferDeclined: {
      title: "Offre d'échange refusée",
      body: "{orgName} a refusé votre offre d'échange.",
    },
    reservationRequested: {
      title: "Nouvelle réservation",
      body: "{guestName} a réservé {cardCount} cartes.",
      bodyForOne: "{guestName} a réservé 1 carte.",
    },
    marketplaceSale: {
      title: "Nouvelle vente sur Mana Pool",
      body: "{orderName} est prête à être préparée.",
    },
    sorterAlert: {
      title: "Alerte de la trieuse",
      body: "{details}",
    },
    autoRepriced: {
      title: "Prix mis à jour",
      body: "Le recalcul automatique a modifié {cardCount} prix de vente.",
      bodyForOne: "Le recalcul automatique a modifié 1 prix de vente.",
    },
    priceWarnings: {
      title: "Alerte de prix",
      body: "Le prix de {cardCount} cartes a varié au-delà de votre limite.",
      bodyForOne: "Le prix de 1 carte a varié au-delà de votre limite.",
    },
    bulkJobFinished: {
      title: "Tâche en arrière-plan terminée",
      body: "{task} : {cardCount} cartes.",
      bodyForOne: "{task} : 1 carte.",
    },
    bulkJobFailed: {
      title: "Tâche en arrière-plan interrompue",
      body: "{task} : interrompu avant la fin. Ouvrez Mault pour réessayer.",
    },
  },
};

export const PUSH_DEVICE_REGISTRATION_RATE_LIMIT_REQUESTS = 10;
export const PUSH_DEVICE_REGISTRATION_RATE_LIMIT_WINDOW_MS = 60_000;
export const PUSH_DEVICE_REGISTRATION_RATE_LIMIT_MAX_ENTRIES = 10_000;
export const PUSH_DEVICE_REGISTRATION_RATE_LIMITED_MESSAGE =
  "Too many push notification updates. Wait a minute and try again.";

export const PUSH_DEVICE_INVALID_MESSAGE = "Invalid push notification device.";
export const PUSH_DEVICE_IMPERSONATING_MESSAGE = "Push notifications can't be set up while impersonating.";
export const PUSH_NOTIFICATIONS_UNAVAILABLE_MESSAGE = "Push notifications aren't available.";
