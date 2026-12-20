const base =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg px-5 text-lg font-semibold transition-transform active:translate-y-px disabled:cursor-wait disabled:opacity-60";

export const button = {
  primary: `${base} bg-marigold text-ink hover:bg-marigold-deep`,
  onDark: `${base} border-2 border-paper/40 text-paper hover:border-paper`,
  dark: `${base} bg-peacock text-paper hover:bg-peacock-deep`,
  quiet: `${base} border-2 border-ink/20 text-ink hover:border-ink/50`,
};
