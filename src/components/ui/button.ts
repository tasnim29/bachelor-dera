const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control px-4 font-semibold transition duration-200 ease-out-quick active:scale-[0.97] disabled:cursor-wait disabled:opacity-60";

export const button = {
  primary: `${base} bg-accent text-on-accent hover:bg-accent-strong`,
  quiet: `${base} border border-control/60 text-ink hover:border-control hover:bg-raised`,
  onPanelQuiet: `${base} border border-on-panel/35 text-on-panel hover:border-on-panel hover:bg-on-panel/10`,
};
