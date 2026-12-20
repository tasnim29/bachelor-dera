import type { ReactNode } from "react";
import { Face, INK, Steam, line } from "./ink";

type ArtProps = { className?: string };

function Art({ className = "", children }: ArtProps & { children: ReactNode }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`overflow-visible ${className}`}>
      {children}
    </svg>
  );
}

const shade = { fill: INK, opacity: 0.1 };

/** Lunch: a plate of rice, curry and egg. The food pops off the plate when `full` is false. */
export function PlateArt({ className, full = true }: ArtProps & { full?: boolean }) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="103" rx="46" ry="6" {...shade} />
      <ellipse cx="60" cy="76" rx="54" ry="27" fill="#fff" {...line} />
      <ellipse cx="60" cy="73" rx="39" ry="17" fill="#f4ece2" {...line} strokeWidth="1.6" />
      <g className={full ? "serve serve-on" : "serve"}>
        <path d="M60 74c4-14 34-14 34 2 0 9-12 13-24 12Z" fill="#e8772e" {...line} />
        <circle cx="76" cy="76" r="3.500" fill="#b3400f" />
        <circle cx="86" cy="79" r="3" fill="#b3400f" />
        <path d="M78 69c2-6 10-7 13-2-4 4-9 5-13 2Z" fill="#5fae4b" {...line} strokeWidth="1.8" />
        <path d="M22 78c0-26 14-40 27-40s27 14 27 40c-6 10-48 10-54 0Z" fill="#fffaf0" {...line} />
        <path d="M33 60l3-4M44 48l4 1M61 51l3 3M66 64l1 4M30 72l4 1" fill="none" stroke="#dccfb8" strokeWidth="2.400" strokeLinecap="round" />
        <Face x={49} y={67} size={0.95} mood="yum" />
        <ellipse cx="66" cy="89" rx="12" ry="7.500" fill="#fff" {...line} />
        <ellipse cx="66" cy="88" rx="5.500" ry="3.800" fill="#ffc23a" {...line} strokeWidth="1.6" />
      </g>
    </Art>
  );
}

/** Dinner: a steaming bowl of fish curry. Empties when `full` is false. */
export function BowlArt({ className, full = true }: ArtProps & { full?: boolean }) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="108" rx="38" ry="6" {...shade} />
      <ellipse cx="60" cy="60" rx="47" ry="13" fill="#c8431a" {...line} />
      <g className={full ? "serve serve-on" : "serve"}>
        <Steam x={60} y={36} />
        <ellipse cx="60" cy="61" rx="41" ry="9.500" fill="#f59a36" {...line} strokeWidth="1.6" />
        <path d="M34 60c5-15 27-17 37-4l10-7v18l-10-6c-11 8-30 9-37-1Z" fill="#9fc6cf" {...line} />
        <circle cx="43" cy="56" r="2.200" fill={INK} />
        <path d="M53 51q4 7 0 12" fill="none" {...line} strokeWidth="1.800" />
        <path d="M83 58c1-7 10-8 13-3-3 5-9 6-13 3Z" fill="#5fae4b" {...line} strokeWidth="1.800" />
      </g>
      <path d="M13 61c8 12 86 12 94 0 0 26-17 44-47 44S13 87 13 61Z" fill="#ff7f4a" {...line} />
      <path d="M22 78c5 15 15 22 28 24-17-1-30-12-33-30Z" fill="#fff" opacity=".28" />
      <Face x={60} y={85} mood={full ? "happy" : "sleepy"} />
    </Art>
  );
}

export function PotArt({ className }: ArtProps) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="112" rx="40" ry="5" {...shade} />
      <Steam x={60} y={25} />
      <path d="M22 64H10M98 64h12" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M20 54h80v34c0 13-9 21-22 21H42c-13 0-22-8-22-21Z" fill="#2f9d74" {...line} />
      <path d="M27 60h8v34c-5-2-8-5-8-11Z" fill="#fff" opacity=".28" />
      <g className="toon-lid">
        <path d="M18 54c3-22 81-22 84 0Z" fill="#49bd8f" {...line} />
        <circle cx="60" cy="33" r="5.500" fill="#ffc23a" {...line} />
      </g>
      <Face x={60} y={80} size={1.15} mood="yum" />
    </Art>
  );
}

export function BasketArt({ className }: ArtProps) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="110" rx="40" ry="5" {...shade} />
      <g className="toon-bob">
        <path d="M38 62 27 24c-2-7 8-9 11-3l13 38Z" fill="#ff8a3c" {...line} />
        <path d="M31 22c-9-3-9-10-6-14 4 2 6 5 7 9 1-5 4-9 8-10 2 6 0 11-5 14Z" fill="#5fae4b" {...line} />
        <path d="m33 35 6-2M37 47l7-2" {...line} strokeWidth="1.800" fill="none" />
      </g>
      <path d="M69 60c-9-28 2-43 11-48 12 9 14 26 5 48Z" fill="#7cc55f" {...line} />
      <path d="M79 58c-2-14-1-28 1-38M79 40l8-9M78 47l-8-8" fill="none" {...line} strokeWidth="1.800" />
      <g className="toon-sway">
        <circle cx="61" cy="50" r="15" fill="#ef4e3a" {...line} />
        <path d="m61 37-6-3m6 3 1-6m-1 6 7-2" fill="none" stroke="#3f8f3c" strokeWidth="4" strokeLinecap="round" />
      </g>
      <path d="M17 58h86l-9 43c-1 5-5 7-9 7H35c-4 0-8-2-9-7Z" fill="#e9ac5b" {...line} />
      <path d="M24 72h72M27 88h66M42 58l5 50M78 58l-5 50" fill="none" stroke="#b97a33" strokeWidth="2.400" opacity=".7" />
      <rect x="12" y="53" width="96" height="11" rx="5.500" fill="#f6c67d" {...line} />
      <ellipse cx="60" cy="85" rx="23" ry="15" fill="#f6c67d" />
      <Face x={60} y={84} />
    </Art>
  );
}

/** The hisab: a wallet with bouncing coins. */
export function WalletArt({ className }: ArtProps) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="108" rx="42" ry="5" {...shade} />
      {[
        [40, 31, 14],
        [70, 22, 17],
      ].map(([cx, cy, r], i) => (
        <g key={cx} className={i ? "toon-bob" : "toon-breathe"}>
          <circle cx={cx} cy={cy} r={r} fill="#ffc83d" {...line} />
          <circle cx={cx} cy={cy} r={r * 0.66} fill="none" stroke="#d1901a" strokeWidth="2" />
          <text x={cx} y={cy + r * 0.36} textAnchor="middle" fontSize={r} fontWeight="700" fill="#8a5a08">
            ৳
          </text>
        </g>
      ))}
      <path d="M14 48c0-6 4-10 10-10h68c6 0 10 4 10 10v46c0 7-4 11-11 11H25c-7 0-11-4-11-11Z" fill="#b9602d" {...line} />
      <path d="M14 52h92c3 0 5 2 5 5v38c0 6-4 10-10 10H25c-7 0-11-4-11-11Z" fill="#dc8046" {...line} />
      <path d="M88 69h23v20H88a10 10 0 0 1 0-20Z" fill="#ffc83d" {...line} />
      <circle cx="91" cy="79" r="3.200" fill={INK} />
      <Face x={48} y={77} />
    </Art>
  );
}

export function BagArt({ className }: ArtProps) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="110" rx="38" ry="5" {...shade} />
      <g className="toon-sway">
        <path d="M42 36V24c0-6 4-9 9-9h18c5 0 9 3 9 9v12" fill="none" {...line} strokeWidth="6" />
        <rect x="16" y="35" width="88" height="70" rx="17" fill="#ffc83d" {...line} />
        <path d="M33 35v70M87 35v70" {...line} stroke="#d98b15" strokeWidth="7" />
        <path d="M72 48 90 41l3 13-17 5Z" fill="#fff" {...line} strokeWidth="2" />
        <Face x={60} y={76} size={1.15} />
      </g>
    </Art>
  );
}

export function HouseArt({ className }: ArtProps) {
  return (
    <Art className={className}>
      <ellipse cx="60" cy="110" rx="48" ry="5" {...shade} />
      <rect x="77" y="17" width="13" height="27" rx="3" fill="#c9582d" {...line} />
      <circle className="toon-float" cx="86" cy="9" r="6" fill="var(--art-steam)" />
      <rect x="22" y="50" width="76" height="58" rx="6" fill="#ffe7bd" {...line} />
      <path d="M10 55 55 15c3-3 7-3 10 0l45 40c3 4 0 8-5 8H15c-5 0-8-4-5-8Z" fill="#ff7f4a" {...line} />
      <path d="M48 108V88c0-16 24-16 24 0v20Z" fill="#2f9d74" {...line} />
      <circle cx="66" cy="95" r="2" fill={INK} />
      <rect x="29" y="83" width="13" height="13" rx="3" fill="#a9ddec" {...line} strokeWidth="2" />
      <rect x="78" y="83" width="13" height="13" rx="3" fill="#a9ddec" {...line} strokeWidth="2" />
      <Face x={60} y={48} />
    </Art>
  );
}

const doodles = [
  "M8 4c5-5 13 0 10 8-2 7-9 11-13 18C2 22 2 10 8 4Z",
  "M2 10c8-9 21-7 26 1-7 8-19 9-26-1Zm3 1h18",
  "M14 3c7 0 11 9 11 15s-5 10-11 10S3 24 3 18 7 3 14 3Z",
  "M3 14h24c0 8-5 13-12 13S3 22 3 14Zm5-4c-2-3 2-4 0-7m7 7c-2-3 2-4 0-7m7 7c-2-3 2-4 0-7",
];

/** Faint food doodles behind a section. The parent needs `relative isolate overflow-hidden`. */
export function FoodDoodles({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute inset-0 -z-10 size-full opacity-15">
      <pattern id={id} width="150" height="130" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
        {doodles.map((d, i) => (
          <path
            key={d}
            d={d}
            transform={`translate(${[12, 88, 48, 112][i]} ${[14, 8, 74, 78][i]}) rotate(${i * 14 - 16})`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.200"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
