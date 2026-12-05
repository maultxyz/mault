export interface ShareLinkLengths {
  tradeLinkHourOptions: number[];
  restrictedShareLinkHourOptions: number[];
  monitorLinkExpiryDays: number[];
}

export interface BillingShareLinkLengths extends ShareLinkLengths {
  tradeLinkHours: number;
  restrictedShareLinkHours: number;
}

export interface ShareLinkDuration {
  unit: "hours" | "days";
  count: number;
}
