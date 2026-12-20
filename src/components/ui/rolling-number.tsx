"use client";

import { useT } from "@/lib/i18n/client";

const DIGITS = { en: "0123456789", bn: "০১২৩৪৫৬৭৮৯" };

/** Shows text such as "৳50.25" whose digits roll to their new value when it changes. */
export function RollingNumber({ text, className = "" }: { text: string; className?: string }) {
  const digits = DIGITS[useT().lang];
  const characters = [...text];
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex leading-none tabular-nums">
        {characters.map((character, i) => {
          // Keys count from the right, so the units column stays the units column.
          const key = characters.length - i;
          const digit = digits.indexOf(character);
          if (digit < 0) return <span key={key}>{character}</span>;
          return (
            <span key={key} className="inline-block h-[1em] overflow-hidden">
              <span
                className="digit-strip block"
                style={{ "--digit": digit } as React.CSSProperties}
              >
                {[...digits].map((n) => (
                  <span key={n} className="block h-[1em]">
                    {n}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
