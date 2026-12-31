export interface TcgtrackingTokenPairing {
  back: string;
  productId: number;
  cardmarketId?: number;
  backCardId?: string;
}

export interface TokenPairingSide {
  name: string;
  nameKey: string;
  numberKey: string;
  label: string;
}

export interface TokenPairingCard {
  id: string;
  nameKey: string;
  numberKey: string;
  setCode: string;
  releasedAt: number;
  cardmarketId: number | null;
}

export interface ResolvedTokenPairing {
  productId: number;
  groupId: number;
  cardmarketId: number | null;
  sides: [TokenPairingSide, TokenPairingSide];
  cards: [TokenPairingCard | null, TokenPairingCard | null];
}
