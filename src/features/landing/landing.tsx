import Link from "next/link";
import { button } from "@/components/ui/button";
import { LineFlower } from "@/components/ui/line-flower";
import { ThemeToggle } from "@/components/ui/theme";
import { SampleMonth } from "./sample-month";

export function Landing() {
  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(70%_80%_at_85%_10%,rgb(53_208_181/0.24),transparent_70%)]"
      />
      <LineFlower className="absolute -top-56 -right-64 -z-10 size-[32rem] text-accent/35 sm:-top-40 sm:-right-52 sm:size-[44rem] lg:-top-24 lg:-right-24 lg:size-[58rem]" />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <p className="font-bn text-2xl font-bold text-accent" lang="bn">
          ব্যাচেলর ডেরা
        </p>
        <ThemeToggle className="text-muted hover:bg-raised hover:text-ink" />
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-20">
        <div className="rise">
          <h1 className="text-5xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-7xl">
            Everyone sees the same hisab.
          </h1>
          <p className="mt-6 max-w-md text-lg text-muted">
            Write down meals and bazar each day. The meal rate works itself out.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className={button.primary}>
              Create an account
            </Link>
            <Link href="/login" className={button.quiet}>
              Log in
            </Link>
          </div>
        </div>
        <div className="rise" style={{ "--i": 3 } as React.CSSProperties}>
          <SampleMonth />
        </div>
      </main>
    </div>
  );
}
