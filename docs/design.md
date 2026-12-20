# Design

A warm, playful look built around sharing food. It should feel like sitting down to eat with your messmates, and stay quick and clear to use every day.

## Colour

Tokens live in `src/app/globals.css` and are named by job. Each has a light and a dark value. Use the tokens, never raw colours, except inside drawings and the two meal colours in charts (yellow for lunch, orange for dinner).

- `page` is cream, `surface` is the normal card, `accent` is orange and means "you can press this".
- `peach`, `leaf` and `lemon` tint cards. Lunch is always lemon and dinner is always peach.
- `hero` to `hero-end` is the orange gradient. Use it once per screen, through `Hero`.
- On peach, use `accent-strong` for orange text. On the hero, text inherits `on-hero`.
- Text must reach 4.5:1 contrast in both themes, and input borders 3:1.

## Type

Baloo Da 2 for headings, big numbers and all Bangla. Nunito for everything else.

## Drawings

They live in `src/components/art` and share one ink colour and line width (`ink.tsx`). Each one has a fixed meaning, so don't use them as decoration elsewhere:

| Drawing | Meaning |
| --- | --- |
| `PlateArt` | Lunch, or a person's own meals. Empty when skipped |
| `BowlArt` | Dinner. Empty when skipped |
| `PotArt` | Cooking, totals for the whole mess, waiting and loading |
| `BasketArt` | Bazar |
| `CategoryArt` | One kind of bazar, such as fish |
| `BillArt` | One kind of shared bill, such as Wi-Fi |
| `WalletArt` | Hisab: deposits, dues and meal rate |
| `BagArt` | Days away |
| `HouseArt` | A mess in a list |
| `TableScene` | The mess together |

They are always decorative (`aria-hidden`), so the words beside them must say everything.

## Shape

Cards use `card` (24px corners, soft shadow) and controls use `rounded-control` (14px). Buttons stand on a solid edge and press down into it (`press`). Don't put a card inside a card; tint an area instead.

## Movement

Everything uses CSS, with no animation library.

- `rise`: content slides up once when it first appears. Stagger with `--i`.
- `lift`: cards rise and tip under the pointer, and the drawing marked `art` grows.
- `fill-x`, `fill-y`: chart bars fill up.
- `RollingNumber`: numbers roll to a new value.
- `Crumbs`: a small burst when something good happens. Don't use it for turning things off.
- `pop-dialog`: dialogs spring in and slip out. Keep their content in place while they close. Use `DialogButton`, and keep errors next to the save button with `FormFooter`.
- Pages and the active menu item move with React's `ViewTransition`.

Nothing may delay an action. All movement stops when the person's device asks for reduced motion.

## Every screen

- Works at 360px wide with no sideways scrolling. Only the month table scrolls, inside its own card. The month report's tables do the same.
- Printed pages are always light and leave out the header and navigation.
- Touch targets are at least 44px.
- Never show made-up figures as if they were real. The welcome page sample is labelled as a sample.

## Text in two languages

- Every text on screen goes through `t`: `const t = await getT()` in Server Components (`@/lib/i18n/server`), `useT()` in Client Components (`@/lib/i18n/client`), and `await getActionT()` in Server Actions (`@/lib/i18n/action`).
- The English text is the key. Add its Bangla to `src/lib/i18n/bn.ts`, or the types fail.
- Write whole sentences with `{parts}` to fill in. Never join pieces, because Bangla puts words in another order.
- Show numbers with `t.number`, money with `t.taka` and dates with `t.date`.
- Pages live in `src/app/[lang]/`. `next.config.ts` picks the language from a cookie, so links never include it.
