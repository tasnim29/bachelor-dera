const COLORS = ["#ffc83d", "#f0654a", "#5fae4b", "#ff9152"];

/** A small burst of food crumbs. Change `key` to play it again. The parent needs `relative`. */
export function Crumbs() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: 12 }, (_, i) => (
        <span
          key={i}
          className="crumb col-start-1 row-start-1 size-2.5 rounded-full odd:h-4 odd:w-2"
          style={{ "--angle": `${i * 30}deg`, background: COLORS[i % 4] } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
