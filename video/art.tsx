// Turns the app's own drawings into plain SVG text for the video.
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BasketArt, BowlArt, FoodDoodles, HouseArt, PlateArt, PotArt } from "@/components/art/food";
import { CategoryArt } from "@/components/art/small";
import { TableScene } from "@/components/art/table-scene";
import { CharacterArt } from "@/features/profile/characters";

const drawings: Record<string, ReactElement> = {
  basket: <BasketArt />,
  bowl: <BowlArt />,
  house: <HouseArt />,
  plate: <PlateArt />,
  pot: <PotArt />,
  table: <TableScene />,
  doodles: <FoodDoodles id="doodles" />,
  rice: <CategoryArt name="rice" />,
  fish: <CategoryArt name="fish" />,
  vegetables: <CategoryArt name="vegetables" />,
  rahim: <CharacterArt name="egg" />,
  karim: <CharacterArt name="tea" />,
  nusrat: <CharacterArt name="fish" />,
};
export const art = Object.fromEntries(
  Object.entries(drawings).map(([name, drawing]) => [name, renderToStaticMarkup(drawing)]),
);
