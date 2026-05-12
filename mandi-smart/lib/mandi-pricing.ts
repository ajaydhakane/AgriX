import type { MandiInsightRow, MandiPriceDoc } from "@/lib/types/mandi";

/** Simple transport model: ₹ per km per quintal (tunable later). */
const RUPEES_PER_KM_PER_QUINTAL = 0.5;

export function estimateTransportPerQuintal(distanceKm: number): number {
  return Math.round(distanceKm * RUPEES_PER_KM_PER_QUINTAL);
}

export function enrichWithNet(rows: MandiPriceDoc[]): MandiInsightRow[] {
  return rows.map((row) => {
    const distanceKm = row.distanceKm ?? 0;
    const transportPerQuintal = estimateTransportPerQuintal(distanceKm);
    return {
      ...row,
      transportPerQuintal,
      netPerQuintal: row.modalPrice - transportPerQuintal,
    };
  });
}
