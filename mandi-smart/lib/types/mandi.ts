export type MandiPriceDoc = {
  commodity: string;
  state: string;
  district: string;
  market: string;
  modalPrice: number;
  arrivalDate: string;
  /** Demo / enriched field: road distance from user's origin district to this mandi (km). */
  distanceKm?: number;
};

export type MandiInsightRow = MandiPriceDoc & {
  transportPerQuintal: number;
  netPerQuintal: number;
};

export type BestMandiResult = {
  market: string;
  district: string;
  modalPrice: number;
  distanceKm: number;
  transportPerQuintal: number;
  extraVsBaselinePerQuintal: number;
  netPerQuintal: number;
};

export type TrendSummary = {
  direction: "up" | "down" | "flat";
  streakDays: number;
  message: string;
};
