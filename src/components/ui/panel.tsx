import type { ReactNode } from "react";
import { LineFlower } from "./line-flower";

/** The dark panel with the line flower: the one decorated surface on a page. */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative isolate overflow-hidden rounded-card bg-panel text-on-panel ${className}`}>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_120%_at_100%_0%,rgb(53_208_181/0.28),transparent_70%)]"
      />
      <LineFlower className="absolute -top-28 -right-28 -z-10 size-96 text-glow/60 sm:-top-40 sm:-right-20 sm:size-[34rem]" />
      {children}
    </div>
  );
}
