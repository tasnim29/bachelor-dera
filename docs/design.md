# Design

The look comes from Bangladeshi rickshaw art: deep peacock green, marigold, vermilion and pink, with scalloped trim. Bold on the surface, calm where people read numbers.

- **Phone first.** Design at 375px, then widen. Daily actions sit within thumb reach.
- **Type:** Anek Bangla for everything, so Bangla and English match. Use `tabular-nums` for amounts.
- **The meal rate is the hero** of the dashboard: the largest number on the screen.
- **Colour has a job.** Peacock: main surfaces. Marigold: the meal rate and primary action. Vermilion: money owed and errors. Pink: focus and small accents.
- Never rely on colour alone. Write "owes ৳250" or "gets back ৳250".
- **Decoration stays at the edges.** Scallops frame a page or header, never tables or forms.
- **Motion answers an action**, such as the rate rolling to its new value after a bazar entry. Respect reduced-motion settings.
- **The rosette** (`src/components/ui/rosette.tsx`) is the signature ornament, for the front and sign-in pages. Things that need an answer, such as join requests, sit on a marigold panel with a double border, like a rickshaw number plate.
- Body text contrast is at least 4.5:1, and tap targets are at least 44px.
- Use the words people already use: bazar, meal, hisab, manager.

Colours are defined in `src/app/globals.css`. Add new ones there, not inline.
