// Shared by every drawing, so they all look like one hand drew them.
export const INK = "var(--art-ink)";
export const line = {
  stroke: INK,
  strokeWidth: 2.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

type Mood = "happy" | "yum" | "sleepy";

/** A small friendly face centred on x, y. */
export function Face({ x, y, size = 1, mood = "happy" }: { x: number; y: number; size?: number; mood?: Mood }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {mood === "sleepy" ? (
        <path d="M-13-2q4 4 8 0M5-2q4 4 8 0" fill="none" {...line} />
      ) : (
        <g className="toon-blink" fill={INK}>
          <ellipse cx="-9" cy="-2" rx="2.6" ry="3.4" />
          <ellipse cx="9" cy="-2" rx="2.6" ry="3.4" />
        </g>
      )}
      <ellipse cx="-15" cy="5" rx="4" ry="2.6" fill="#ff8f7a" opacity=".65" />
      <ellipse cx="15" cy="5" rx="4" ry="2.6" fill="#ff8f7a" opacity=".65" />
      {mood === "yum" ? (
        <>
          <path d="M-6 4h12q-1 8-6 8t-6-8Z" fill="#8f2f22" {...line} strokeWidth="2" />
          <path d="M-2.500 10q2.500-3 5 0" fill="#ff8f7a" />
        </>
      ) : (
        <path d="M-5 5q5 5 10 0" fill="none" {...line} />
      )}
    </g>
  );
}

export function Steam({ x, y }: { x: number; y: number }) {
  return (
    <path
      className="toon-float"
      d={`M${x - 11} ${y}c-5-6 5-9 0-15M${x} ${y - 3}c-5-6 5-9 0-15M${x + 11} ${y}c-5-6 5-9 0-15`}
      fill="none"
      stroke="var(--art-steam)"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
  );
}
