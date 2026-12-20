// A flower in the style of rickshaw back panels: rings of outlined petals.
const rings = [
  { petals: 16, length: 98, width: 17, fill: "var(--color-vermilion)" },
  { petals: 16, length: 80, width: 14, fill: "var(--color-marigold)", turn: 11.25 },
  { petals: 12, length: 62, width: 14, fill: "var(--color-pink)" },
  { petals: 8, length: 40, width: 12, fill: "var(--color-paper)", turn: 22.5 },
];

export function Rosette({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={className}>
      {rings.map(({ petals, length, width, fill, turn = 0 }, ring) => (
        <g key={ring} className="bloom" style={{ animationDelay: `${(rings.length - ring) * 90}ms` }}>
          {Array.from({ length: petals }, (_, i) => (
            <path
              key={i}
              d={`M0 0C${width} ${-length * 0.45} ${width} ${-length * 0.8} 0 ${-length}C${-width} ${-length * 0.8} ${-width} ${-length * 0.45} 0 0Z`}
              transform={`rotate(${turn + (i * 360) / petals})`}
              fill={fill}
              stroke="var(--color-peacock-deep)"
              strokeWidth="1.5"
            />
          ))}
        </g>
      ))}
      <circle r="13" fill="var(--color-marigold)" stroke="var(--color-peacock-deep)" strokeWidth="1.5" />
      <circle r="5" fill="var(--color-vermilion)" />
    </svg>
  );
}
