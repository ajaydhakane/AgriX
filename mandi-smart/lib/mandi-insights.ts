import { SAMPLE_MANDI_PRICES } from "@/lib/sample-prices";
import { enrichWithNet, estimateTransportPerQuintal } from "@/lib/mandi-pricing";
import { getDbName, getMongoClientPromise } from "@/lib/mongodb";
import type {
  BestMandiResult,
  MandiInsightRow,
  MandiPriceDoc,
  TrendSummary,
} from "@/lib/types/mandi";

const COLLECTION = "mandi_prices";

export type MandiQuery = {
  commodity: string;
  state: string;
  district?: string;
};

function normalize(s: string): string {
  return s.trim();
}

function filterSample(
  rows: MandiPriceDoc[],
  q: MandiQuery,
): MandiPriceDoc[] {
  const commodity = normalize(q.commodity);
  const state = normalize(q.state);
  const district = q.district ? normalize(q.district) : undefined;
  return rows.filter((r) => {
    const okC =
      r.commodity.toLowerCase() === commodity.toLowerCase() ||
      r.commodity === commodity;
    const okS =
      r.state.toLowerCase() === state.toLowerCase() || r.state === state;
    const okD =
      !district ||
      r.district.toLowerCase() === district.toLowerCase() ||
      r.district === district;
    return okC && okS && okD;
  });
}

export async function loadMandiPrices(q: MandiQuery): Promise<MandiPriceDoc[]> {
  const commodity = normalize(q.commodity);
  const state = normalize(q.state);
  const district = q.district ? normalize(q.district) : undefined;

  const clientPromise = getMongoClientPromise();
  if (clientPromise) {
    try {
      const client = await clientPromise;
      const col = client.db(getDbName()).collection<MandiPriceDoc>(COLLECTION);
      const filter: Record<string, unknown> = {
        commodity: { $regex: new RegExp(`^${escapeRegex(commodity)}$`, "i") },
        state: { $regex: new RegExp(`^${escapeRegex(state)}$`, "i") },
      };
      if (district) {
        filter.district = {
          $regex: new RegExp(`^${escapeRegex(district)}$`, "i"),
        };
      }
      const fromDb = await col
        .find(filter)
        .sort({ arrivalDate: -1 })
        .limit(800)
        .toArray();
      if (fromDb.length > 0) {
        return fromDb.map((doc) => ({
          commodity: doc.commodity,
          state: doc.state,
          district: doc.district,
          market: doc.market,
          modalPrice: doc.modalPrice,
          arrivalDate: doc.arrivalDate,
          distanceKm: doc.distanceKm,
        }));
      }
    } catch {
      // fall through to sample data
    }
  }

  return filterSample(SAMPLE_MANDI_PRICES, q);
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function pickBestMandi(
  rows: MandiPriceDoc[],
  originDistrict?: string,
): BestMandiResult | null {
  const enriched = enrichWithNet(rows);
  if (enriched.length === 0) return null;

  const latestDate = enriched.reduce(
    (max, r) => (r.arrivalDate > max ? r.arrivalDate : max),
    enriched[0].arrivalDate,
  );
  const latest = enriched.filter((r) => r.arrivalDate === latestDate);

  const baselineCandidates = originDistrict
    ? latest.filter(
        (r) =>
          r.district.toLowerCase() === originDistrict.toLowerCase() ||
          r.market.toLowerCase().includes(originDistrict.toLowerCase()),
      )
    : latest;

  const baselinePrice =
    baselineCandidates.length > 0
      ? Math.max(...baselineCandidates.map((r) => r.modalPrice))
      : Math.min(...latest.map((r) => r.modalPrice));

  let best: MandiInsightRow | null = null;
  for (const row of latest) {
    if (!best || row.netPerQuintal > best.netPerQuintal) best = row;
  }
  if (!best) return null;

  const distanceKm = best.distanceKm ?? 0;
  const transportPerQuintal = estimateTransportPerQuintal(distanceKm);
  const extraVsBaselinePerQuintal = best.modalPrice - baselinePrice;

  return {
    market: best.market,
    district: best.district,
    modalPrice: best.modalPrice,
    distanceKm,
    transportPerQuintal,
    extraVsBaselinePerQuintal,
    netPerQuintal: best.netPerQuintal,
  };
}

export function rankNearby(rows: MandiPriceDoc[]): MandiInsightRow[] {
  const enriched = enrichWithNet(rows);
  const latestDate = enriched.reduce(
    (max, r) => (r.arrivalDate > max ? r.arrivalDate : max),
    enriched[0]?.arrivalDate ?? "",
  );
  if (!latestDate) return [];
  const latest = enriched.filter((r) => r.arrivalDate === latestDate);
  const byMarket = new Map<string, MandiInsightRow>();
  for (const row of latest) {
    const key = `${row.market}|${row.district}`;
    const prev = byMarket.get(key);
    if (!prev || row.netPerQuintal > prev.netPerQuintal) byMarket.set(key, row);
  }
  return [...byMarket.values()].sort((a, b) => b.netPerQuintal - a.netPerQuintal);
}

export function summarizeTrend(rows: MandiPriceDoc[]): TrendSummary {
  if (rows.length === 0) {
    return {
      direction: "flat",
      streakDays: 0,
      message: "Not enough data yet for a trend.",
    };
  }

  const byDate = new Map<string, number[]>();
  for (const r of rows) {
    const list = byDate.get(r.arrivalDate) ?? [];
    list.push(r.modalPrice);
    byDate.set(r.arrivalDate, list);
  }

  const dates = [...byDate.keys()].sort();
  const series = dates.map((d) => {
    const prices = byDate.get(d) ?? [];
    const avg = prices.reduce((a, b) => a + b, 0) / prices.length;
    return { date: d, avg };
  });

  if (series.length < 2) {
    return {
      direction: "flat",
      streakDays: series.length,
      message: "Collecting more days of prices to show momentum.",
    };
  }

  let direction: "up" | "down" | "flat" = "flat";
  if (series[series.length - 1].avg > series[series.length - 2].avg)
    direction = "up";
  else if (series[series.length - 1].avg < series[series.length - 2].avg)
    direction = "down";

  let streak = 1;
  for (let i = series.length - 1; i > 0; i--) {
    const cur = series[i].avg;
    const prev = series[i - 1].avg;
    const step =
      cur > prev ? "up" : cur < prev ? "down" : ("flat" as const);
    if (step !== direction || step === "flat") break;
    streak++;
  }

  const label = rows[0]?.commodity ?? "Crop";
  const message =
    direction === "up"
      ? `${label} prices rising for ${streak} day${streak === 1 ? "" : "s"}.`
      : direction === "down"
        ? `${label} prices cooling for ${streak} day${streak === 1 ? "" : "s"}.`
        : `${label} prices are steady recently.`;

  return { direction, streakDays: streak, message };
}
