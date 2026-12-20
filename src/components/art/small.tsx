import type { ReactNode } from "react";
import type { BillKind, Category } from "@/features/money/kinds";
import { INK, line } from "./ink";

const pen = { ...line, strokeWidth: 2.2 } as const;

const categories: Record<Category, ReactNode> = {
  store: (
    <>
      <path d="M8 20h32v22H8Z" fill="#fff" {...pen} />
      <path d="M26 27h9v15h-9Z" fill="#b9602b" {...pen} />
      <path d="M13 27h8v7h-8Z" fill="#a9d3dc" {...pen} />
      <path d="M9 6h30l5 13c0 6-8 6-10 1-2 5-8 5-10 0-2 5-8 5-10 0-2 5-10 5-10-1Z" fill="#ff7f4a" {...pen} />
    </>
  ),
  rice: (
    <>
      <path d="M9 24c1-17 29-17 30 0Z" fill="#fffaf0" {...pen} />
      <path d="M6 24h36c0 11-7 17-18 17S6 35 6 24Z" fill="#ff7f4a" {...pen} />
      <path d="M18 17l2-2M25 14l2 1M30 19l1-2" fill="none" {...pen} stroke="#d8c8ab" />
    </>
  ),
  vegetables: (
    <>
      <path d="M22 16 8 41c14 0 23-7 25-17Z" fill="#ff8a3c" {...pen} />
      <path d="M27 20c-3-8 0-14 4-16 3 4 3 8 1 12 4-4 9-5 13-3-1 6-7 10-14 10Z" fill="#5fae4b" {...pen} />
      <path d="m19 25 4 3M15 32l4 3" fill="none" {...pen} />
    </>
  ),
  fish: (
    <>
      <path d="M33 24 45 14v20Z" fill="#6fa3b0" {...pen} />
      <path d="M4 25c7-14 24-16 33-1-9 15-26 14-33 1Z" fill="#a9d3dc" {...pen} />
      <circle cx="13" cy="22" r="2" fill={INK} />
      <path d="M21 17q5 7 0 14" fill="none" {...pen} />
    </>
  ),
  chicken: (
    <>
      <path d="m25 29 10 10" fill="none" {...pen} strokeWidth="8" />
      <path d="m25 29 10 10" fill="none" {...pen} stroke="#fff" strokeWidth="4" />
      <circle cx="39" cy="38" r="3.500" fill="#fff" {...pen} />
      <circle cx="35" cy="42" r="3.500" fill="#fff" {...pen} />
      <path d="M8 10c8-8 23-3 24 9 1 9-8 14-15 12C6 29 1 18 8 10Z" fill="#d97b32" {...pen} />
      <path d="M11 15c2-4 6-5 9-4" fill="none" {...pen} stroke="#f7c48f" />
    </>
  ),
  beef: (
    <>
      <path d="M8 14c8-10 24-8 31 1 6 9 2 20-8 23-9 3-13-4-18-6C4 29 2 21 8 14Z" fill="#fff" {...pen} />
      <path d="M12 17c6-7 18-6 23 1 4 7 1 14-6 16-7 1-9-5-15-7-5-2-5-7-2-10Z" fill="#e4574c" {...pen} strokeWidth="1.600" />
      <circle cx="21" cy="19" r="4" fill="#fff" {...pen} />
    </>
  ),
  eggs: (
    <>
      <path d="M19 8c7 0 12 11 12 19s-5 13-12 13S7 35 7 27 12 8 19 8Z" fill="#f3c9a0" {...pen} />
      <path d="M32 15c6 0 10 8 10 15s-4 11-10 11-10-4-10-11 4-15 10-15Z" fill="#fff8ee" {...pen} />
    </>
  ),
  dal: (
    <>
      <path d="M18 14c-3-4 3-5 0-9M28 14c-3-4 3-5 0-9" fill="none" {...pen} stroke="var(--art-steam)" />
      <path d="M5 22h38c0 12-8 19-19 19S5 34 5 22Z" fill="#8bbf6a" {...pen} />
      <ellipse cx="24" cy="22" rx="19" ry="5.500" fill="#ffc23a" {...pen} />
    </>
  ),
  oil: (
    <>
      <path d="M19 10h10v6c6 3 8 7 8 12v10c0 3-2 5-5 5H16c-3 0-5-2-5-5V28c0-5 2-9 8-12Z" fill="#ffd65c" {...pen} />
      <rect x="18" y="4" width="12" height="7" rx="2" fill="#ef4e3a" {...pen} />
      <path d="M24 23c5 6 5 11 0 11s-5-5 0-11Z" fill="#fff" {...pen} strokeWidth="1.600" />
    </>
  ),
  spices: (
    <>
      <path d="M9 13c11-1 14 5 19 12 4 6 9 9 14 9-7 8-19 7-26-2C11 26 8 20 9 13Z" fill="#ef4e3a" {...pen} />
      <path d="M9 14C4 13 3 9 5 5c3 1 5 2 6 4 4-1 7 0 8 3-3 3-6 4-10 2Z" fill="#5fae4b" {...pen} />
    </>
  ),
  other: (
    <>
      <path d="M17 17v-6c0-8 14-8 14 0v6" fill="none" {...pen} />
      <path d="M9 16h30l3 26H6Z" fill="#ffc83d" {...pen} />
      <path d="M18 29q6 6 12 0" fill="none" {...pen} />
    </>
  ),
};

const bills: Record<BillKind, ReactNode> = {
  rent: (
    <>
      <path d="M10 22h28v20H10Z" fill="#ffe7bd" {...pen} />
      <path d="M5 24 24 7l19 17Z" fill="#ff7f4a" {...pen} />
      <path d="M20 42V32h8v10Z" fill="#2f9d74" {...pen} />
    </>
  ),
  wifi: (
    <>
      <path d="M12 27V10M36 27V10" fill="none" {...pen} />
      <path d="M19 15q5-5 10 0M16 10q8-8 16 0" fill="none" {...pen} stroke="#2f9d74" strokeWidth="3" />
      <rect x="5" y="26" width="38" height="14" rx="5" fill="#a9d3dc" {...pen} />
      <path d="M13 33h1M20 33h1M27 33h8" fill="none" {...pen} />
    </>
  ),
  gas: (
    <path
      d="M25 4c2 9 13 13 13 25 0 9-6 14-14 14S10 38 10 29c0-6 3-9 5-13 2 3 3 5 5 6 1-7 2-12 5-18Z"
      fill="#ff8a3c"
      {...pen}
    />
  ),
  electricity: (
    <>
      <path d="M24 5c9 0 14 6 14 13 0 6-4 9-6 14H16c-2-5-6-8-6-14C10 11 15 5 24 5Z" fill="#ffd65c" {...pen} />
      <path d="M17 32h14v6c0 3-3 5-7 5s-7-2-7-5Z" fill="#c9d2d6" {...pen} />
      <path d="m25 12-6 9h9l-5 8" fill="none" {...pen} />
    </>
  ),
  cook: (
    <>
      <path d="M13 25C3 24 4 10 14 12c3-9 17-9 20 0 10-2 11 12 1 13v10H13Z" fill="#fff" {...pen} />
      <path d="M13 35h22v7H13Z" fill="#ff7f4a" {...pen} />
      <path d="M20 22v6M28 22v6" fill="none" {...pen} />
    </>
  ),
  other: (
    <>
      <path d="M10 5h28v37l-5-4-4 4-5-4-5 4-4-4-5 4Z" fill="#fff" {...pen} />
      <path d="M17 14h14M17 21h14M17 28h8" fill="none" {...pen} stroke="#e08a4a" />
    </>
  ),
};

type Props = { className?: string };

const Small = ({ className = "size-10", children }: Props & { children: ReactNode }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 overflow-visible ${className}`}>
    {children}
  </svg>
);

export const CategoryArt = ({ name, className }: Props & { name: Category }) => (
  <Small className={className}>{categories[name]}</Small>
);
export const BillArt = ({ name, className }: Props & { name: BillKind }) => (
  <Small className={className}>{bills[name]}</Small>
);
