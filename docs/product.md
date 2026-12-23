# Product

ব্যাচেলর ডেরা (Bachelor Dera, "the bachelors' den") is one place for everything about running a mess in Bangladesh. It starts by replacing the paper khata: daily meals, bazar, deposits, and the month-end hisab. Tagline: মেসের সবকিছু, এক জায়গায়।

## People

- **Manager**: one per mess at a time. Can fix any entry, makes the bazar schedule, accepts and removes members, and will close the month once that is built. The role is handed over, usually monthly.
- **Member**: turns their own meals on or off, adds bazar, deposits and bills, and can see every entry.

There is no site-wide admin dashboard in version 1.

## Website and app

- **Website first**, designed for phones and installable from the browser.
- **Android and iOS app next**, using the same accounts, database and rules.
- To make that possible, business rules live in plain server functions, never inside pages or components. The app reaches them through the API at `/api/v1/` (`src/features/api/routes.ts`), which uses the same input checks as the website and answers problems in the person's language (`x-lang: bn`).
- The app logs in through `/api/auth` like the website, saying its origin is `bachelordera://`, and keeps the token it gets back. The API takes only that bearer token, never the website's cookie, so other websites can't use someone's login with it. `GET /api/v1/me` includes the person's own email, so the app can check their password again before deleting the account.

## Usernames and joining

- Everyone picks a unique username at sign-up, and a funny one is encouraged. 3 to 20 letters, numbers or `_`. Capital letters don't make it different.
- Inside a mess, people are shown by their real name. The username is added when two people share a name, and is shown in the member list, join requests and the profile.
- Anyone logged in can see the list of messes: name, manager's username and number of members. Nothing else is public.
- A person taps Join, and the manager accepts or declines. Nobody sees inside a mess before that.
- A person can wait for one mess at a time, and can cancel.
- The manager can make another member the manager, and becomes a normal member. There is always exactly one.
- Only the manager can remove someone, and picks their last day, back to the start of last month. Anyone can leave by themselves, with today as the last day. A manager hands over first, unless nobody else is left, and then the mess closes.
- Someone who left stays in the months they lived there, with a full share of their last month's rent and bills. Coming back in the same month continues the old stay, with no meals for the days away.
- Deleting an account asks for the password, and the person has to leave their mess first. Their login, email, username, picture and devices are deleted. Their name stays in old months.
- Logging in always uses the email, because usernames are public.
- Signing up sends a welcome email with a link to confirm the address. The app works without confirming. Nobody else ever sees a person's email.
- Forgotten password: a link by email, good for one use within an hour. It logs the person out everywhere. The page never says whether an email has an account.

## Profile

- Opened from the picture at the top of every page. People change their username and picture there, and log out.
- A picture is an uploaded GIF or photo, or one of our own animated characters. Without one, the first letter of their name is shown.
- Photos are cropped and shrunk in the browser, which also removes GPS location. GIFs stay as they are, up to 2 MB.
- Only logged-in people can open uploaded pictures.

## Meals

- Lunch and dinner, one meal each. There is no breakfast.
- Everyone is counted for both, every day from the day they join, until they turn a meal off.
- There is no closing time. Members change their own meals for today and up to 60 days ahead.
- Past days are fixed by the manager only, so nobody can lower an old count before the hisab. The manager can change anyone's meals, and those changes are recorded.
- Every member sees everyone's meals.

## Bazar entry

Manual, with no receipt photos. One bazar trip has a date, a shopper and any number of lines:

| Category | Item (optional) | Quantity (optional) | Amount |
|---|---|---|---|
| Vegetables | Potato, begun | | 180 |
| Chicken | | 2 kg | 420 |
| Rice | Miniket | 10 kg | 650 |

The trip total, month total and meal rate are always calculated by the app, never typed.

Categories: store bill (one total for everything taken from a shop on credit), rice, vegetables, fish, chicken, beef and mutton, eggs, dal, oil, spices, other. Each has a fixed unit, so prices per kg, piece or litre can be compared later.

- Members add, change and delete their own trips. The manager can do this for anyone's.
- The shopper must have lived in the mess on that day, and no entry can be in the future.
- Every member sees every trip, and every change is recorded.

## Bazar schedule

- One person does the bazar each day. The manager makes the schedule for the rest of this month, or for next month.
- Days are shared equally: 6 people and 30 days is 5 each. When it doesn't divide, nobody gets more than one extra day, and extra days go to whoever has had the fewest.
- The manager chooses who takes turns and how many days in a row, and can give any day from today on to someone else. Changes are recorded.
- The calendar shows each person's photo with their name under it.
- The home page shows who is on bazar now, how far into their turn they are, what was added today and who is next.
- It is a plan only. Anyone can still add bazar on any day.

## Rent, shared bills and deposits

Both parts are off in a new mess, so the hisab is about meals only. The manager can turn on rent and bills, deposits, or both. Rent and bills that are turned off are kept but left out of the hisab and the report.

- Each person has their own rent, written once. It stays from that month on until it changes. Members set their own, and the manager can set anyone's.
- Anyone can add a bill or a deposit, for anyone. Each shows who added it, and only that person or the manager can change or delete it. Changes are recorded.
- Bills are Wi-Fi, gas, electricity, cook's salary or other. Each says who paid it, or that no member has yet. Whoever adds it chooses who shares it, and it is split equally in whole taka.
- Fixed bills are the same every month, such as gas, Wi-Fi and the cook. The manager writes them once, and they count from that month on, shared by everyone there, until they change. A bill entered for the same thing counts instead, for that month only.
- Deposits already added still count after deposits are turned off.

## The hisab

- Meal rate = total bazar / total meals
- Member's meal cost = their meals x meal rate
- Needs to pay = meal cost - already paid, plus rent and share of bills when the mess uses them
- Already paid = whole bills they paid for everyone + bazar from their own pocket + deposits

Example with rent and bills on: rent 4,000, food 1,000 and a 400 share of a 1,200 electricity bill is 5,400. Whoever paid that electricity bill pays 4,200.

Rules:

- Guest meals count towards the member who invited the guest.
- Rent, Wi-Fi, gas and the cook's salary are split separately and never affect the meal rate.
- If a shopper pays from their own pocket, that amount comes off what they pay.
- Shares are in whole taka. Leftover taka from rounding are distributed so that all shares add up exactly to the total.
- What everyone pays together equals what is still owed to others: rent, the store and unpaid bills, less any deposits.
- Each person's hisab reads like a paper khata: rent, bills and meals, and the total. The meal amount is their meal cost less their own bazar, so it can be a minus.
- "Where the money goes" lists what everyone's payments cover (house rent, bazar on credit, bills) and adds up to exactly what they pay. A whole month worked out on paper is one of the tests.

Closing a month isn't built yet. When it is:

- A month with bazar but no meals cannot be closed.
- A closed month is locked. Corrections go into the next month as an adjustment.

## Month report

Any month on one page, for every member to read, print or save as PDF: the meal rate, everyone's meals, meal cost and own bazar, rent, bills and the result, who needs to pay and who gets money back, who paid each bill and how it was split, bazar by category, and where the money goes. A running month says which day it goes up to.

## Why did the meal rate go up?

On the Hisab page, from a mess's second month. Compares a month with the one before it. The meal rate is bazar divided by meals, so the app can say exactly what moved it:

- **By category**: how many taka each category added to or took off every meal.
- **Price or amount**: where quantities were written down, whether the price per kg rose or the mess bought more.
- **Fewer meals**: when fewer people ate, the same bazar is shared by fewer meals.

It needs two months of entries, uses only arithmetic, and never blames a person.

- It compares by the day, so a running month is fair against a whole one. The meal rate is bazar a day divided by meals a day.
- Fewer or more meals a day get their own line: what last month's bazar would cost for each meal now. Each category adds the rest. The lines add up exactly to the change in the shown rate.
- Price per kg, litre or piece is shown when both months have quantities. Grams or pieces for every meal are shown only when every line in both months has one.
- The four biggest categories are shown, and the rest are added up as "Everything else".

## Mess Wrapped

A fun page for any month, opened from the Hisab page, and from the home page in the first week of the next month. It shows the meals, bazar and meal rate, the khadok of the month (most of their own meals), the bazar hero (most bazar money), the host of the month (most guest meals), chicken against fish against beef, the biggest bazar day, the busiest kitchen day, the meal rate against last month, and the person's own share. Ties share the title. A share button sends a short text through the phone's share menu, and a screenshot shares the picture.

## Languages

- English by default, with a button in the header for Bangla. The choice is remembered on that device.
- Bangla also changes dates, money and numbers, and the reminders sent to that device. Amounts can be typed in Bangla digits in either language.
- Names people write themselves (people, messes, items) stay as written.

## How-it-works video

A one-minute animated film on the welcome page and at `/how-it-works`, linked in every footer. It's spoken and subtitled in Bangla or English, following the chosen language, and only starts when someone presses play. `video/README.md` says how to change it.

## Reminders

- Notifications on a phone or computer, with the device's own sound, even when the site is closed. No SMS, because it costs money for every message.
- Lunch at 10:00 and dinner at 19:00, Bangladesh time. They never change anything: meals count unless cancelled. Someone who already cancelled that meal, or is away, isn't asked.
- Your bazar day: 19:00 the evening before, and 8:00 that morning.
- Turned on per device. Meals and bazar can be turned off separately on the profile. Logging out turns them off on that device.
- A reminder is only due for an hour, so a late one is never sent.
- Phones need the site to be on https, so they work on the live site. iPhones also need it on the home screen.

## Version 1

1. Sign up with a unique username, create a mess, ask to join one from the list
2. Meals: lunch and dinner, guests, days away
3. Bazar, deposits and shared bills
4. Live meal rate and balances
5. A printable month report
6. Removing members, leaving a mess and deleting an account

All of these are built. Month closing and a change history every member can read come later.

## Later

- **Duties**: cleaning schedule
- **People**: rooms and seats, emergency contacts
- **Together**: notices, voting, complaints, house rules
- **Empty seats**: post a vacant seat and find a new member
- **Extras**: weekly menu, low-balance alerts, price history, WhatsApp summary

## Assumptions to confirm

- Sign-in uses email and password, because SMS codes cost money.
- A person belongs to one active mess at a time.
- Other bills are split equally between the people chosen.
