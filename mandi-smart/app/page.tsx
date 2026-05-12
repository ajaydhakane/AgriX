import { CROPS, DISTRICTS, STATES } from "@/lib/constants";

export default function Home() {
  return (
    <div className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-8 px-4 py-10">
      <header className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">
          MandiSmart
        </p>
        <h1 className="text-3xl font-bold leading-tight text-zinc-900">
          Smart selling assistant for farmers
        </h1>
        <p className="text-lg text-zinc-700">
          See where selling pays more after travel, not just raw mandi tables.
        </p>
      </header>

      <form
        action="/results"
        method="get"
        className="flex flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200"
      >
        <label className="flex flex-col gap-2">
          <span className="text-base font-semibold text-zinc-800">Crop</span>
          <select
            name="commodity"
            defaultValue="Onion"
            className="rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-lg text-zinc-900"
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-base font-semibold text-zinc-800">State</span>
          <select
            name="state"
            defaultValue="Maharashtra"
            className="rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-lg text-zinc-900"
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-base font-semibold text-zinc-800">
            Your district (optional)
          </span>
          <select
            name="district"
            defaultValue="Pune"
            className="rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-lg text-zinc-900"
          >
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="rounded-xl bg-emerald-700 px-4 py-4 text-lg font-semibold text-white shadow hover:bg-emerald-800"
        >
          Show where to sell
        </button>
      </form>
    </div>
  );
}
