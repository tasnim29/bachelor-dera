const paths = {
  Home: "M4 11.500 12 4.500l8 7M6 10v9h12v-9M10 19v-5h4v5",
  Meals: "M3.500 12h17c0 5-3.500 8-8.500 8s-8.500-3-8.500-8ZM8 9c-1.500-2 1.500-2.500 0-5M12 9c-1.500-2 1.500-2.500 0-5M16 9c-1.500-2 1.500-2.500 0-5",
  Bazar: "M3.500 10h17l-2 10h-13ZM7.500 10 10 4M16.500 10 14 4M9.500 13.500v3M14.500 13.500v3",
  Hisab: "M6 4h12v16H6ZM9 8h6M9 12h2M13.500 12H15M9 16h2M13.500 16H15",
};

export function NavIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5 group-hover:-rotate-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
