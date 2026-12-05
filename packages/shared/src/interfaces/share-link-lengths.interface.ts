export interface ShareLinkLengths {
  tradeLinkHours: number;
  restrictedShareLinkHours: number;
  monitorLinkExpiryDays: number[];
}

export interface ShareLinkDuration {
  unit: "hours" | "days";
  count: number;
}
