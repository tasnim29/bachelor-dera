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

## Going live

A push to `main` deploys to https://bachelor-dera.vercel.app and runs new migrations on the live database, which holds real people's data. Run `pnpm check` and `pnpm build` first, and keep migrations safe for existing rows. Reminders and the nightly backup are scheduled in `vercel.json`.

## Where code goes

- `src/app/[lang]/`: routes only. Keep pages thin. Links leave out the language.
- `src/features/<area>/`: UI, server actions and queries for one area (auth, backup, landing, meals, mess, money, profile, reminders)
- `src/components/ui/`: shared components with no business logic
- `src/db/schema/`: tables, exported from `index.ts`
- `src/lib/`: small pure helpers
- `mobile/`: the Expo app. It imports pure files from `src/` through `@/` (texts, money, dates, types), so keep those free of Next.js and the database. Its own code uses `~/`.

## Rules

- Money is integer paisa. Use `src/lib/money.ts` to parse and format it.
- Hisab calculations are pure functions with tests, and shares must add up exactly to the total.
- Every query and server action checks that the user belongs to that mess. Manager actions also check the role.
- A mobile app shares this backend. Keep business rules in plain server functions, with server actions as thin wrappers. Input checks live in each area's `inputs.ts`, and every server action also gets a route in `src/features/api/routes.ts`, with a test.
- Every text on screen goes through `t` and has Bangla in `src/lib/i18n/bn.ts` (see `docs/design.md`).
- Validate all input with Zod on the server.
- Bazar is entered manually by category and amount. No receipt photos.
- Login forms call `/api/auth` through `authClient`, never `auth.api` in a server action: rate limits only apply there.
- Read the user with `requireUser()` inside a `<Suspense>` boundary, and read a mess only through `getMyMess()`.
- Tests that need a database use PGlite with the real migrations (see `src/features/mess/service.test.ts`).
- Never edit a migration that has already been applied.
- A new table goes in `SAVED` or `LEFT_OUT` in `src/features/backup/service.ts`, or the backup test fails. If it holds personal data, also clear it in `src/features/auth/delete-account.ts`.
- Never delete a membership or a `user` row with mess history. Use `src/features/mess/leaving.ts` and `delete-account.ts`, so old hisab stays right.
- Never commit `.env.local`. The repository is public, so keep real names, numbers and emails out of code, tests and docs.
