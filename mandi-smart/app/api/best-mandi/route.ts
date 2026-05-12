import { NextResponse } from "next/server";
import { loadMandiPrices, pickBestMandi, rankNearby } from "@/lib/mandi-insights";

export const runtime = "nodejs";

const CACHE =
  "public, s-maxage=21600, stale-while-revalidate=3600";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const commodity = searchParams.get("commodity") ?? "";
  const state = searchParams.get("state") ?? "";
  const district = searchParams.get("district") ?? undefined;

  if (!commodity.trim() || !state.trim()) {
    return NextResponse.json(
      { error: "commodity and state are required" },
      { status: 400 },
    );
  }

  const rows = await loadMandiPrices({ commodity, state });
  const best = pickBestMandi(rows, district);
  const nearby = rankNearby(rows);

  return NextResponse.json(
    { best, nearby },
    { headers: { "Cache-Control": CACHE } },
  );
}
