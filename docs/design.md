# Design

Modern and calm, with one memory of Bangladeshi rickshaw art: the flower, redrawn as fine lines.

- **Phone first.** Design at 375px, then widen. Daily actions sit within thumb reach.
- **Type:** Geist for English and numbers, Noto Sans Bengali for Bangla. Use `tabular-nums` for amounts.
- **Colours are named by job** in `src/app/globals.css`: `page`, `surface`, `raised`, `ink`, `muted`, `line`, `accent`, `danger`. Every colour has a light and a dark value. Never write a colour in a component.
- **One accent.** Teal marks the main action and where you are. Gold (`rate`) is only for the meal rate, on a dark panel. Red (`danger`) is only for money owed and errors.
- **Dark mode:** surfaces get lighter as they rise, and shadows aren't used. It follows the device until someone presses the button.
- **Corners are tight:** `rounded-control` (6px) and `rounded-card` (10px). No pills, and pictures are squares with the same corners.
- **One decorated surface per page:** `Panel`, with the line flower. Tables and forms stay plain.
- **The meal rate is the hero** of the dashboard: the largest number on the screen.
- Never rely on colour alone. Write "owes ৳250" or "gets back ৳250".
- **Motion:** content rises in once (`rise`), numbers roll (`RollingNumber`), dialogs spring open and the theme opens from its button. Animate only transform and opacity, and always respect reduced-motion settings.
- Profile characters are small. They belong to people, not to the app's look.
- Body text contrast is at least 4.5:1, and tap targets are at least 44px.
- Use the words people already use: bazar, meal, hisab, manager.
