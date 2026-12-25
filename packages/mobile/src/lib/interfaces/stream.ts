import type { CardReservationRequestGroup, MyCardReservation } from "@magic-vault/shared";
import type { ScanLockInfo } from "@magic-vault/shared";
import type { OutgoingTradeOffer, TradeOffer } from "@magic-vault/shared";
import type { AnnouncementSeverity, AutoRepriceRun, BulkJob } from "@magic-vault/shared";
import type { BackgroundTasks } from "@/lib/interfaces/bulk-jobs";

export type { ScanLockInfo };

export interface AppAlert {
  id: string;
  severity: AnnouncementSeverity;
  message: string;
  link?: string | null;
  isDismissible?: boolean;
}

export interface AlertsSheetProps {
  visible: boolean;
  backgroundTasks: BackgroundTasks;
  onOpenBackgroundTask: (job: BulkJob) => void;
  onOpenBackgroundTasks: () => void;
  alerts: AppAlert[];
  tradeOffers: TradeOffer[];
  reservationAlerts: MyCardReservation[];
  declinedTradeOffers: OutgoingTradeOffer[];
  reservationRequestsToPull: CardReservationRequestGroup[];
  priceUpdateCardCount: number;
  onOpenPriceUpdates: () => void;
  autoRepriceAlert: AutoRepriceRun | null;
  onOpenPriceChanges: () => void;
  priceWarningCount: number;
  onOpenPriceWarnings: () => void;
  onOpenTradeOffer: (guid: string) => void;
  onOpenSentTradeOffer: (guid: string) => void;
  onOpenReservations: () => void;
  onOpenReservationRequests: () => void;
  onClose: () => void;
}


export interface AlertsRefresh {
  refresh: () => Promise<boolean>;
  isRefreshing: boolean;
}
