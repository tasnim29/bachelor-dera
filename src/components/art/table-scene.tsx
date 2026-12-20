import type { ReactNode } from "react";
import { Face, INK, Steam, line } from "./ink";

type Person = { x: number; skin: string; shirt: string; hair: ReactNode; motion: string; mood: "happy" | "yum" };

const HAIR = "#3b241c";
const people: Person[] = [
  {
    x: 104,
    skin: "#c98a5b",
    shirt: "#ffc83d",
    motion: "toon-breathe",
    mood: "yum",
    hair: <path d="M-35-4c-5-30 14-40 35-40s40 10 35 40c-5-12-9-19-15-22-12 7-32 7-42 2-6 4-10 11-13 20Z" fill={HAIR} {...line} />,
  },
  {
    x: 240,
    skin: "#e7b184",
    shirt: "#2f9d74",
    motion: "toon-bob",
    mood: "happy",
    hair: (
      <>
        <circle cx="0" cy="-47" r="13" fill={HAIR} {...line} />
        <path d="M-36 8c-7-42 12-50 36-50s43 8 36 50c-4-5-6-16-8-25-18-2-30-7-38-15-5 11-13 17-19 19-2 8-3 16-7 21Z" fill={HAIR} {...line} />
      </>
    ),
  },
  {
    x: 376,
    skin: "#a96d45",
    shirt: "#ef6a4c",
    motion: "toon-breathe",
    mood: "yum",
    hair: (
      <path d="M-35 0c-9-7-6-17-1-19-2-10 7-17 14-15 3-9 14-11 21-5 8-7 20-4 22 5 9-1 15 7 13 15 6 4 8 13 1 19-4-8-8-13-13-15-14 5-33 5-43 0-7 3-11 8-14 15Z" fill={HAIR} {...line} />
    ),
  },
];

/** Messmates sharing a meal: the app's main picture. */
export function TableScene({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 310" aria-hidden="true" className={`overflow-visible ${className}`}>
      <path d="M44 226C10 120 92 18 224 22c150-8 244 92 212 204Z" fill="var(--art-glow)" />
      {people.map(({ x, skin, shirt, hair, motion, mood }) => (
        <g key={x} transform={`translate(${x} 128)`}>
          <path d="M-56 112c0-46 22-66 56-66s56 20 56 66Z" fill={shirt} {...line} />
          <path d="M-12 34h24v14c-5 9-19 9-24 0Z" fill={skin} {...line} />
          <g className={motion}>
            <circle cx="-36" cy="4" r="7" fill={skin} {...line} />
            <circle cx="36" cy="4" r="7" fill={skin} {...line} />
            <path d="M-35-4c0-24 14-34 35-34s35 10 35 34c0 28-16 45-35 45S-35 24-35-4Z" fill={skin} {...line} />
            {hair}
            <Face x={0} y={7} size={1.1} mood={mood} />
          </g>
        </g>
      ))}
      <path d="M18 218h444c8 0 12 6 11 13l-9 56c-1 8-6 12-14 12H30c-8 0-13-4-14-12L7 231c-1-7 3-13 11-13Z" fill="#ff7f4a" {...line} />
      <path d="M13 240c17 20 41 20 57 0 17 20 41 20 57 0 17 20 41 20 57 0 17 20 41 20 57 0 17 20 41 20 57 0 17 20 41 20 57 0 17 20 41 20 57 0 14 18 40 20 55 2" fill="none" stroke="#fff" strokeWidth="5" opacity=".6" />
      {/* Rice */}
      <g transform="translate(104 206)">
        <path d="M-32 2c2-32 62-32 64 0Z" fill="#fffaf0" {...line} />
        <path d="M-44 2h88c0 20-16 30-44 30S-44 22-44 2Z" fill="#fff" {...line} />
        <path d="M-32 15q32 11 64 0" fill="none" stroke="#ff7f4a" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* The big pot */}
      <g transform="translate(240 190)">
        <Steam x={0} y={-22} />
        <path d="M-54 14h-12M54 14h12" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
        <ellipse cx="0" cy="0" rx="54" ry="12" fill="#f59a36" {...line} />
        <path d="M-28-1c5-10 22-11 30-3l8-5v14l-8-4c-9 5-25 5-30-2Z" fill="#9fc6cf" {...line} strokeWidth="2" />
        <path d="M22 0c2-7 12-8 16-2-4 5-11 6-16 2Z" fill="#5fae4b" {...line} strokeWidth="2" />
        <path d="M-54 1c10 14 98 14 108 0v26c0 14-9 22-24 22h-60c-15 0-24-8-24-22Z" fill="#4a5560" {...line} />
        <path d="M-45 14h7v24c-5-2-7-5-7-10Z" fill="#fff" opacity=".25" />
      </g>
      {/* Egg curry and a glass */}
      <g transform="translate(362 210)">
        <ellipse cx="0" cy="10" rx="48" ry="17" fill="#fff" {...line} />
        <ellipse cx="0" cy="8" rx="35" ry="10" fill="#f59a36" {...line} strokeWidth="1.800" />
        <ellipse cx="-12" cy="3" rx="13" ry="9" fill="#fff" {...line} />
        <ellipse cx="-12" cy="3" rx="5.500" ry="4" fill="#ffc23a" />
        <ellipse cx="14" cy="5" rx="13" ry="9" fill="#fff" {...line} />
        <ellipse cx="14" cy="5" rx="5.500" ry="4" fill="#ffc23a" />
      </g>
      <path d="M426 176h26l-4 48h-18Z" fill="#cdeaf2" {...line} />
      <path d="M428 192h22l-3 29h-16Z" fill="#8fd0e3" />
    </svg>
  );
}
