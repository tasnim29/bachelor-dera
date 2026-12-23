# ব্যাচেলর ডেরা · Bachelor Dera

**মেসের সবকিছু, এক জায়গায়।** Everything about your mess, in one place.

The name means "the bachelors' den". It is for the students and working people in Bangladesh who share a mess, and it starts with what they argue about most: meals and money.

**Live at [bachelor-dera.vercel.app](https://bachelor-dera.vercel.app)**

> **Status:** meals, bazar, rent, bills, the month-end hisab and reminders all work, in Bangla and English. The first real mess starts in January 2027. See the [roadmap](docs/roadmap.md).

## The problem

Many students in Bangladesh live together in a mess. They share a kitchen, take turns doing the bazar, and split the cost by how many meals each person ate.

One member, the manager, usually tracks all of this in a paper khata or a spreadsheet. That causes trouble every month:

- **Meals get miscounted.** Someone says they were away on the 12th, and nobody can check.
- **Bazar costs go missing.** A forgotten entry changes the meal rate for everyone.
- **Nobody knows the rate until the end.** By then, the money is already spent.
- **Month-end takes hours.** One wrong number means starting the calculation again.
- **Trust suffers.** Only the manager sees the khata, so an honest mistake can look like cheating.

## The idea

Bachelor Dera starts as one shared khata that every member can open on their phone. Members manage their own meals, whoever did the bazar writes it down, and the app does the maths.

### How a month works

1. **Start.** The manager creates the mess. Members find it in the list and tap Join, and the manager accepts them.
2. **Every day.** Everyone is counted for lunch and dinner. Members turn off the ones they'll skip and add guests.
3. **After each bazar.** The shopper's spending is entered by category, such as vegetables 180 and meat 420. The app adds it up.
4. **Any time.** Everyone can see the current meal rate and their own balance.
5. **Month end.** Each member sees what they owe or get back, and anyone can print the month's report or save it as a PDF.

Someone who moves out leaves the mess, or the manager removes them. They stay in the hisab of the months they lived there.

### The calculation

| | Example |
|---|---|
| Total bazar | ৳18,000 |
| Total meals | 360 |
| **Meal rate** = bazar ÷ meals | **৳50** |
| Rahim's 55 meals × ৳50 | ৳2,750 |
| Rahim paid for bazar himself | ৳3,000 |
| **Rahim gets back** | **৳250** |

Rent, Wi-Fi, gas and the cook's salary are split separately, so they never change the meal rate. A mess can turn them on, along with deposits, or leave them out.

## What it focuses on

- **Openness:** every member sees every entry, not only the manager.
- **No surprises:** the meal rate is live all month, not revealed at the end.
- **Exact money:** shares always add up to the total, down to the last paisa.
- **Quick entry:** adding a bazar trip should be faster than writing it on paper.

## Beyond meals

Once meals and money work well, the app grows to cover the rest of mess life: cleaning turns, rooms and seats, notices and voting, and finding a new member for an empty seat.

## Website and app

The website came first, designed for phones. The Android app in `mobile/` does everything the website does, with the same accounts and data. It can be shared as a free APK file, without the Play Store. iPhone users add the website to the Home Screen.

## Built with

Next.js, TypeScript, PostgreSQL, Drizzle and Tailwind CSS. The mobile app uses Expo (React Native).

## Run it locally

You need Node.js 24, pnpm and PostgreSQL.

1. `pnpm install`
2. Copy `.env.example` to `.env.local` and fill in your PostgreSQL password and a login secret
3. `pnpm db:setup`, then `pnpm db:migrate`, to create the database and its tables
4. `pnpm dev`, then open http://localhost:3000

On the original development computer, the project has its own database in `.postgres/`. Run `pnpm db:start` after a reboot, before `pnpm dev`.

Reminders and emails are optional. `.env.example` says which settings they need.

Run `pnpm check` for types, lint and tests. It also type-checks the mobile app, which shares texts and types with the website.

To try the mobile app, run `npm ci` in `mobile/`, then `npx expo start`, and open it in Expo Go on a phone. It talks to the live site unless `EXPO_PUBLIC_API_URL` points elsewhere. To make the APK, run `npx eas-cli build -p android --profile apk` in `mobile/` with a free Expo account. Reminders on the phone are set on the phone itself, so no push service is needed.

## Hosting

The site runs on Vercel with a Neon PostgreSQL database. A push to `main` updates the database tables and goes live in a few minutes. `vercel.json` schedules the reminders and a nightly backup by email, and `scripts/restore-backup.mts` puts a backup into an empty database.

## Docs

- [Product](docs/product.md): features and calculation rules
- [Data model](docs/data-model.md)
- [Design](docs/design.md)
- [Roadmap](docs/roadmap.md)
