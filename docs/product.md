# Product

ব্যাচেলর ডেরা (Bachelor Dera, "the bachelors' den") is one place for everything about running a mess in Bangladesh. It starts by replacing the paper khata: daily meals, bazar, deposits, and the month-end hisab. Tagline: মেসের সবকিছু, এক জায়গায়।

## People

- **Manager**: one per mess per month. Records bazar, deposits and bills, and closes the month. The role is handed over, usually monthly.
- **Member**: turns their own meals on or off and can see every entry.

There is no site-wide admin dashboard in version 1.

## Website and app

- **Website first**, designed for phones and installable from the browser.
- **Android and iOS app next**, using the same accounts, database and rules.
- To make that possible, business rules live in plain server functions, never inside pages or components. The app can then reach them through an API.

## Usernames and joining

- Everyone picks a unique username at sign-up, and a funny one is encouraged. 3 to 20 letters, numbers or `_`. Capital letters don't make it different.
- Anyone logged in can see the list of messes: name, manager's username and number of members. Nothing else is public.
- A person taps Join, and the manager accepts or declines. Nobody sees inside a mess before that.
- A person can wait for one mess at a time, and can cancel.
- The manager can make another member the manager, and becomes a normal member. There is always exactly one.
- Logging in always uses the email, because usernames are public.

## Profile

- Opened from the picture at the top of every page. People change their username and picture there, and log out.
- A picture is an uploaded GIF or photo, or one of our own animated characters. Without one, the first letter of the username is shown.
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

| Category | Item (optional) | Amount |
|---|---|---|
| Vegetables | Potato, begun | 180 |
| Meat | Chicken | 420 |
| Rice | | 650 |

The trip total, month total and meal rate are always calculated by the app, never typed.

Starting categories: rice, vegetables, fish, meat, eggs, lentils, oil and spices, other.

## The hisab

- Meal rate = total bazar / total meals
- Member's meal cost = their meals x meal rate
- Balance = deposits - meal cost - share of other bills

Example: 18,000 / 360 = 50 taka. A member with 55 meals and a 3,000 deposit has 3,000 - 2,750 = 250 left, before other bills.

Rules:

- Guest meals count towards the member who invited the guest.
- Rent, Wi-Fi, gas and the cook's salary are split separately and never affect the meal rate.
- If a shopper pays from their own pocket, that amount also counts as their deposit.
- Leftover paisa from rounding are distributed so that all shares add up exactly to the total.
- A month with bazar but no meals cannot be closed.
- A closed month is locked. Corrections go into the next month as an adjustment.

## Version 1

1. Sign up with a unique username, create a mess, ask to join one from the list
2. Meals: lunch and dinner, guests, days away
3. Bazar, deposits and shared bills
4. Live meal rate and balances
5. Month closing and a printable report
6. Change history visible to all members

## Later

- **Duties**: bazar turns, cleaning schedule, reminders
- **People**: rooms and seats, joining and leaving, emergency contacts
- **Together**: notices, voting, complaints, house rules
- **Empty seats**: post a vacant seat and find a new member
- **Extras**: weekly menu, low-balance alerts, price history, WhatsApp summary, full Bangla interface

## Assumptions to confirm

- Sign-in uses email and password, because SMS codes cost money.
- A person belongs to one active mess at a time.
- Other bills are split equally unless the manager changes the shares.
