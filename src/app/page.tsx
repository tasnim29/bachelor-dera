import { formatTaka } from "@/lib/money";

// Sample month, until real data exists.
const bazar = 1_800_000;
const meals = 360;

export default function Home() {
  return (
    <main className="min-h-dvh bg-peacock text-paper">
      <div className="h-3 bg-marigold" />
      <div className="scallop" />
      <div className="mx-auto max-w-5xl px-6 py-14 sm:py-20">
        <p className="text-3xl font-bold text-marigold" lang="bn">
          ব্যাচেলর ডেরা
        </p>
        <h1 className="mt-3 max-w-2xl text-5xl leading-[1.05] font-bold text-balance sm:text-7xl">
          Everyone sees the same hisab.
        </h1>
        <p className="mt-5 max-w-lg text-lg text-paper/80">
          Write down meals and bazar each day. The meal rate works itself out.
        </p>

        <dl className="mt-14 grid gap-6 border-t border-paper/25 pt-8 sm:grid-cols-3">
          <div>
            <dt className="text-paper/75">Total bazar</dt>
            <dd className="text-4xl font-semibold tabular-nums">{formatTaka(bazar)}</dd>
          </div>
          <div>
            <dt className="text-paper/75">Total meals</dt>
            <dd className="text-4xl font-semibold tabular-nums">{meals}</dd>
          </div>
          <div>
            <dt className="text-marigold">Meal rate</dt>
            <dd className="text-6xl leading-none font-bold text-marigold tabular-nums">
              {formatTaka(bazar / meals)}
            </dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-paper/75">Sample month</p>
      </div>
    </main>
  );
}
