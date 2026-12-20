import type { ReactNode } from "react";
import type { Plain } from "@/lib/i18n";
import type { Character } from "./picture";

// Drawn for this app on a 100 x 100 square and shown in a circle. Motion classes: globals.css
const ink = "var(--art-ink)";
const line = { stroke: ink, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const drawings: Record<Character, { label: Plain; background: string; art: ReactNode }> = {
  egg: {
    label: "Sleepy egg",
    background: "var(--art-peacock)",
    art: (
      <>
        <g className="toon-breathe">
          <path d="M50 27c17 0 27 22 27 37 0 16-12 25-27 25S23 80 23 64c0-15 10-37 27-37Z" fill="#fff" {...line} />
          <path d="M33 59q6 6 12 0M55 59q6 6 12 0" fill="none" {...line} />
          <ellipse cx="50" cy="72" rx="4" ry="5" fill={ink} />
          <path d="M30 42C33 20 55 12 80 24c-9 2-11 8-10 18-13-6-27-6-40 0Z" fill="var(--art-vermilion)" {...line} />
          <circle cx="82" cy="25" r="6" fill="var(--art-marigold)" {...line} />
        </g>
        <path className="toon-float" d="M12 34h10L12 46h10" fill="none" stroke="var(--art-marigold)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  chili: {
    label: "Angry chilli",
    background: "var(--art-marigold)",
    art: (
      <g className="toon-shake">
        <path d="M34 30c14-8 36-4 40 14 4 22-14 42-46 46 14-10 14-20 8-32-5-10-8-21-2-28Z" fill="var(--art-vermilion)" {...line} />
        <path d="M34 32c4-10 14-12 24-10 6 1 10 5 12 10-8-2-12 2-16 4-6-4-12-5-20-4Z" fill="#2f8f4e" {...line} />
        <path d="M56 23c0-8 4-12 10-13" fill="none" {...line} stroke="#2f8f4e" strokeWidth="6" />
        <circle cx="46" cy="52" r="5.5" fill="#fff" {...line} />
        <circle cx="62" cy="52" r="5.5" fill="#fff" {...line} />
        <circle cx="47" cy="53" r="2" fill={ink} />
        <circle cx="61" cy="53" r="2" fill={ink} />
        <path d="m39 42 11 5M69 42l-11 5M47 68q7-7 13 0" fill="none" {...line} />
      </g>
    ),
  },
  tea: {
    label: "Happy tea",
    background: "var(--art-pink)",
    art: (
      <>
        <path className="toon-float" d="M40 32c-6-7 6-10 0-18M56 32c-6-7 6-10 0-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <g className="toon-bob">
          <path d="M71 50c17-4 18 22-4 21" fill="none" {...line} strokeWidth="6" />
          <path d="M23 42h50l-5 36c-1 6-4 8-9 8H37c-5 0-8-2-9-8Z" fill="#fff" {...line} />
          <ellipse cx="48" cy="42" rx="25" ry="6" fill="#b5652b" {...line} />
          <path d="M34 60q4-6 8 0M54 60q4-6 8 0" fill="none" {...line} />
          <path d="M41 68h14q-1 9-7 9t-7-9Z" fill="var(--art-vermilion)" {...line} />
        </g>
      </>
    ),
  },
  fish: {
    label: "Ilish king",
    background: "#a9dcd3",
    art: (
      <g className="toon-sway">
        <path d="M66 58 90 42v34Z" fill="#8fa9b3" {...line} />
        <path d="M10 60c10-20 42-24 60-2-16 24-50 24-60 2Z" fill="#e6eef0" {...line} />
        <path d="M40 46q8 13 0 28M52 48q7 11 0 22" fill="none" {...line} stroke="#8fa9b3" />
        <circle cx="27" cy="56" r="6" fill="#fff" {...line} />
        <circle cx="26" cy="56" r="2.5" fill={ink} />
        <path d="M14 66q6 4 11 1" fill="none" {...line} />
        <path d="m24 42-5-20 11 8 7-13 7 13 11-8-5 18q-13-4-26 2Z" fill="var(--art-marigold)" {...line} />
      </g>
    ),
  },
  chicken: {
    label: "Surprised chicken",
    background: "var(--art-vermilion)",
    art: (
      <g className="toon-bob">
        <path d="M34 30c-5-12 5-17 10-9 2-12 14-11 14 0 8-6 14 2 7 12Z" fill="var(--art-pink)" {...line} />
        <path d="M50 27c18 0 24 16 24 32 0 12 5 22 9 34H17c4-12 9-22 9-34 0-16 6-32 24-32Z" fill="#fff" {...line} />
        <circle cx="39" cy="49" r="9" fill="#fff" {...line} />
        <circle cx="62" cy="49" r="9" fill="#fff" {...line} />
        <circle cx="41" cy="50" r="3" fill={ink} />
        <circle cx="59" cy="50" r="3" fill={ink} />
        <path d="M41 62q9-7 19 0l-9 13Z" fill="var(--art-marigold)" {...line} />
        <path d="M46 75q-1 10 4 10t4-10" fill="var(--art-pink)" {...line} />
      </g>
    ),
  },
  pot: {
    label: "Cool handi",
    background: "#cfd8f5",
    art: (
      <>
        <path d="M20 46c-9 34 6 44 30 44s39-10 30-44Z" fill="#4a4f57" {...line} />
        <path d="M17 46h66" fill="none" {...line} strokeWidth="7" />
        <g className="toon-lid">
          <path d="M24 41c4-16 48-16 52 0Z" fill="#8b929c" {...line} />
          <circle cx="50" cy="25" r="5" fill="var(--art-marigold)" {...line} />
        </g>
        <path d="M27 57h46" fill="none" {...line} stroke="#000" strokeWidth="4" />
        <path d="M29 57h18v5c0 11-18 11-18 0ZM53 57h18v5c0 11-18 11-18 0Z" fill="#000" {...line} stroke="#000" />
        <path d="m33 60 5 5M57 60l5 5" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M42 78q10 6 17-3" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </>
    ),
  },
};

export const characterLabel = (name: Character) => drawings[name].label;

export function CharacterArt({ name }: { name: Character }) {
  const { background, art } = drawings[name];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full" style={{ background }}>
      {art}
    </svg>
  );
}
