import type { ReactNode } from "react";
import { FoodDoodles } from "@/components/art/food";

type Props = { id: string; art: ReactNode; children: ReactNode };

/** The big orange card at the top of a screen, with its picture on the right. */
export function Hero({ id, art, children }: Props) {
  return (
    <div className="rise card relative isolate grid items-center gap-x-6 overflow-hidden bg-linear-to-br from-hero to-hero-end px-5 pt-6 text-on-hero sm:grid-cols-[1.1fr_1fr] sm:px-9 sm:pt-0">
      <FoodDoodles id={id} />
      <div className="min-w-0 sm:py-9">{children}</div>
      <div className="mx-auto mt-4 w-full max-w-md self-end sm:mt-0">{art}</div>
    </div>
  );
}
