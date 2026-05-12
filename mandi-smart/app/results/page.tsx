import Link from "next/link";
import {
  loadMandiPrices,
  pickBestMandi,
  rankNearby,
  summarizeTrend,
} from "@/lib/mandi-insights";
import { CROPS, STATES } from "@/lib/constants";

type Search = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  if (Array.isArray(v)) return v[0];
  return v;
}

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const commodity = first(sp.commodity) ?? "Onion";
  const state = first(sp.state) ?? "Maharashtra";
  const district = first(sp.district);

  const rows = await loadMandiPrices({ commodity, state });
  const best = pickBestMandi(rows, district);
  const nearby = rankNearby(rows);
  const trend = summarizeTrend(rows);

  const validCrop = CROPS.includes(commodity as (typeof CROPS)[number]);
  const validState = STATES.includes(state as (typeof STATES)[number]);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <Link
          href="/"
          className="text-sm font-medium text-emerald-800 underline-offset-4 hover:underline"
        >
          ← Change crop or location
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
          Selling assistant
        </h1>
        <p className="text-lg text-zinc-700">
          {commodity} in {state}
          {district ? ` · near ${district}` : ""}
        </p>
        {(!validCrop || !validState) && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Demo lists only sample crops and states for now. Try Onion in
            Maharashtra.
          </p>
        )}
      </header>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Best mandi today
        </h2>
        {best ? (
          <div className="mt-3 space-y-2">
            <p className="text-2xl font-bold text-emerald-900">{best.market}</p>
            <p className="text-base text-zinc-700">{best.district}</p>
            <dl className="mt-4 grid grid-cols-1 gap-3 text-lg sm:grid-cols-2">
              <div className="rounded-xl bg-emerald-50 px-4 py-3">
                <dt className="text-sm text-emerald-800">Modal price</dt>
                <dd className="font-semibold text-emerald-950">
                  ₹{best.modalPrice}/q
                </dd>
              </div>
              <div className="rounded-xl bg-zinc-50 px-4 py-3">
                <dt className="text-sm text-zinc-600">Distance</dt>
                <dd className="font-semibold text-zinc-900">
                  {best.distanceKm} km
                </dd>
              </div>
              <div className="rounded-xl bg-zinc-50 px-4 py-3">
                <dt className="text-sm text-zinc-600">Est. transport</dt>
                <dd className="font-semibold text-zinc-900">
                  −₹{best.transportPerQuintal}/q
                </dd>
              </div>
              <div className="rounded-xl bg-emerald-50 px-4 py-3">
                <dt className="text-sm text-emerald-800">Extra vs baseline</dt>
                <dd className="font-semibold text-emerald-950">
                  {best.extraVsBaselinePerQuintal >= 0 ? "+" : ""}₹
                  {best.extraVsBaselinePerQuintal}/q
                </dd>
              </div>
            </dl>
            <p className="pt-2 text-base font-medium text-zinc-800">
              Net after travel:{" "}
              <span className="text-emerald-800">
                ₹{best.netPerQuintal}/q estimated
              </span>
            </p>
          </div>
        ) : (
          <p className="mt-3 text-zinc-600">No mandi rows for this search yet.</p>
        )}
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Nearby mandis (latest day)
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {nearby.map((m) => (
            <li
              key={`${m.market}-${m.district}`}
              className="flex flex-col gap-1 rounded-xl bg-zinc-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-lg font-semibold text-zinc-900">{m.market}</p>
                <p className="text-sm text-zinc-600">{m.district}</p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-lg font-bold text-emerald-900">
                  ₹{m.modalPrice}/q
                </p>
                <p className="text-sm text-zinc-600">
                  Net ₹{m.netPerQuintal}/q · {m.distanceKm ?? "—"} km
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Price momentum
        </h2>
        <p className="mt-3 text-xl font-medium text-zinc-900">{trend.message}</p>
        <p className="mt-2 text-sm text-zinc-500">
          Based on modal prices in your search (demo or live data).
        </p>
      </section>
    </div>
  );
}
