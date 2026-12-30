export interface ReadyToListCard {
  id: number;
  scanId: string;
  collectionGuid: string;
}

export interface ReadyToListSelection {
  cards: ReadyToListCard[];
  remainingCardCount: number;
}
