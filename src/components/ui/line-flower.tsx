// A fine-line version of the flowers painted on rickshaws.
const rings = [
  { petals: 24, reach: 72, width: 11 },
  { petals: 16, reach: 50, width: 11 },
  { petals: 12, reach: 30, width: 8 },
];

export function LineFlower({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={`line-flower ${className}`}>
      {rings.map(({ petals, reach, width }, ring) =>
        Array.from({ length: petals }, (_, i) => (
          <ellipse
            key={`${ring}-${i}`}
            cy={-reach / 1.5}
            rx={width}
            ry={reach / 1.5}
            pathLength="1"
            transform={`rotate(${(i * 360) / petals})`}
            fill="none"
            stroke="currentColor"
            strokeWidth="0.45"
            style={{ "--i": i } as React.CSSProperties}
          />
        )),
      )}
    </svg>
  );
}
