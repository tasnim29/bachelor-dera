"use client";

/** Shows text such as "৳50.25" whose digits roll to their new value when it changes. */
export function RollingNumber({ text, className = "" }: { text: string; className?: string }) {
  const characters = [...text];
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex leading-none tabular-nums">
        {characters.map((character, i) => {
          // Keys count from the right, so the units column stays the units column.
          const key = characters.length - i;
          if (!/\d/.test(character)) return <span key={key}>{character}</span>;
          return (
            <span key={key} className="inline-block h-[1em] overflow-hidden">
              <span
                className="digit-strip block"
                style={{ "--digit": Number(character) } as React.CSSProperties}
              >
                {Array.from({ length: 10 }, (_, n) => (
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
