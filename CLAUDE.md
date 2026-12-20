@AGENTS.md

# ব্যাচেলর ডেরা (Bachelor Dera)

Everything about running a student or bachelor mess in Bangladesh, starting with meals and money. Next.js App Router, TypeScript, PostgreSQL with Drizzle, Tailwind CSS 4.

Read before working on the matching area: `docs/product.md` (features and hisab rules), `docs/data-model.md`, `docs/design.md`, `docs/roadmap.md`.

## Commands

- `pnpm dev`: development server
- `pnpm check`: types, lint and tests. Run before calling work finished.
- `pnpm db:start` / `pnpm db:stop`: the local project database in `.postgres/` (port 5433). Start it after a reboot.
- `pnpm db:setup`: create the database if missing
- `pnpm db:generate` then `pnpm db:migrate`: after changing the schema

## Where code goes

- `src/app/[lang]/`: routes only. Keep pages thin. Links leave out the language.
- `src/features/<area>/`: UI, server actions and queries for one area (meals, mess, money, profile, reminders)
- `src/components/ui/`: shared components with no business logic
- `src/db/schema/`: tables, exported from `index.ts`
- `src/lib/`: small pure helpers

## Rules

- Money is integer paisa. Use `src/lib/money.ts` to parse and format it.
- Hisab calculations are pure functions with tests, and shares must add up exactly to the total.
- Every query and server action checks that the user belongs to that mess. Manager actions also check the role.
- A mobile app will share this backend. Keep business rules in plain server functions, with server actions as thin wrappers.
- Every text on screen goes through `t` and has Bangla in `src/lib/i18n/bn.ts` (see `docs/design.md`).
- Validate all input with Zod on the server.
- Bazar is entered manually by category and amount. No receipt photos.
- Login forms call `/api/auth` through `authClient`, never `auth.api` in a server action: rate limits only apply there.
- Read the user with `requireUser()` inside a `<Suspense>` boundary, and read a mess only through `getMyMess()`.
- Tests that need a database use PGlite with the real migrations (see `src/features/mess/service.test.ts`).
- Never edit a migration that has already been applied.
- Never commit `.env.local`.
