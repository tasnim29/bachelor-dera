const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-control px-5 font-bold disabled:cursor-wait disabled:opacity-60";

export const button = {
  primary: `${base} press bg-accent text-on-accent [--edge:var(--color-accent-edge)] hover:bg-accent-strong`,
  quiet: `${base} press border-2 border-line bg-surface text-ink [--edge:var(--color-line)]`,
};

export const textLink =
  "inline-flex min-h-11 cursor-pointer items-center font-bold text-accent underline decoration-2 underline-offset-4 transition-colors hover:text-accent-strong";
