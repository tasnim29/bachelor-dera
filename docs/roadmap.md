# Roadmap

Each phase ends with something usable and `pnpm check` passing.

- [x] **0. Workspace**: Next.js, TypeScript, PostgreSQL tooling, tests, theme, docs
- [x] **1. Accounts and mess**: sign up with a username, sign in, create a mess, ask to join one, profile with pictures, app layout
- [x] **2. New look**: theme with dark mode on every page, one address for visitors and members, hand over the manager role
- [x] **3. Meals**: lunch and dinner on or off, guests, days away, cook count, month table
- [x] **3b. Food theme**: full redesign with food drawings, animation and a dashboard home page
- [x] **4. Money**: bazar with category lines, deposits, shared bills, running meal rate, bazar schedule
- [x] **5. Hisab**: calculation with full tests, who pays what, optional rent and bills, month report to print or save as PDF
- [x] **5a. Reminders**: meals and bazar days, on phones and computers, plus a footer on every page
- [x] **5c. Bangla**: every screen in English or Bangla, switched from the header
- [x] **5d. How-it-works video**: one minute, animated, spoken in English or Bangla
- [x] **5b. Why did the meal rate go up?**: compares with last month by category, price and number of meals
- [x] **5e. Mess Wrapped**: the fun side of a month, ready to share
- [ ] **6. Month end** (later, if messes ask for it): closing the month, carrying balances into the next one
- [ ] **7. Trust and polish**: change history screen
- [x] **8a. Account emails**: welcome and confirm, forgotten password
- [x] **8b. Online**: https://bachelor-dera.vercel.app on Vercel, with a Neon database in Singapore. A push to `main` goes live. A backup is emailed to the app's mailbox every night at 3 (`src/features/backup`)
- [x] **8c. Leaving**: the manager removes a member, anyone can leave, and anyone can delete their account
- [ ] **8. Launch**: trial with one real mess from January 2027
- [ ] **9. Mobile app**: API for the existing features (done, `/api/v1`), then the Expo app for Android and iOS in `mobile/`. Done: login, sign-up, finding or creating a mess, members, meals, going home, adding and editing bazar, the hisab with why the meal rate changed, Mess Wrapped, profile and deleting an account. Still on the website only: deposits, bills, rent, the bazar schedule, changing past meals, uploading a picture and reminders. Then a free Android app file (APK) to share directly, with no Play Store fee. iPhone users keep the website, added to the Home Screen.
- [ ] **10. Mess life**: cleaning turns, rooms and seats, notices, voting
- [ ] **11. Empty seats**: post a vacancy and find a new member

Changes are written to `audit_log` from phase 2 (manager handover) on, so history is complete before its screen exists.
