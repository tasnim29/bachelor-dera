import { paths } from "./nav-paths";

export function NavIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 transition-transform duration-300 ease-spring group-hover:-translate-y-0.5 group-hover:-rotate-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
