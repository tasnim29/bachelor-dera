// The website's colours and fonts (src/app/globals.css and docs/design.md), for both themes.
import { useColorScheme } from "react-native";
import { useLang } from "./lang";

const light = {
  page: "#fff8ed",
  surface: "#ffffff",
  raised: "#fcefdd",
  line: "#f0dfc9",
  control: "#9a8571",
  ink: "#2e2823",
  muted: "#6b5e53",
  accent: "#c8410b",
  accentStrong: "#b03606",
  accentEdge: "#8a2a04",
  onAccent: "#ffffff",
  danger: "#b3123f",
  peach: "#ffe6d3",
  leaf: "#e1f3d8",
  leafDeep: "#2c7336",
  lemon: "#fff0bd",
  lemonDeep: "#805600",
  hero: "#ffb676",
  heroEnd: "#ff9152",
  onHero: "#3a1a08",
};
export type Colors = typeof light;

const dark: Colors = {
  page: "#1b1512",
  surface: "#271f1a",
  raised: "#352a23",
  line: "#45372d",
  control: "#9b8674",
  ink: "#fcf1e5",
  muted: "#c9b7a6",
  accent: "#ff9d66",
  accentStrong: "#ffb386",
  accentEdge: "#c2622f",
  onAccent: "#2d1305",
  danger: "#ff93a8",
  peach: "#4a2c1c",
  leaf: "#263d25",
  leafDeep: "#9bdb90",
  lemon: "#463815",
  lemonDeep: "#ffd769",
  hero: "#7a3a18",
  heroEnd: "#552510",
  onHero: "#ffeedd",
};

export const radius = { card: 24, control: 14 };

/** The colours for the phone's light or dark mode. */
export function useColors(): Colors {
  return useColorScheme() === "dark" ? dark : light;
}

/** Baloo Da 2 for headings, big numbers and all Bangla. Nunito for the rest. */
export function useFonts() {
  const { lang } = useLang();
  const bangla = lang === "bn";
  return {
    display: "BalooDa2_800ExtraBold",
    heading: "BalooDa2_700Bold",
    body: bangla ? "BalooDa2_500Medium" : "Nunito_500Medium",
    bold: bangla ? "BalooDa2_700Bold" : "Nunito_700Bold",
  };
}
