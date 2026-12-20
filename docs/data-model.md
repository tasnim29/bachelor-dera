# Data model

Tables are added phase by phase in `src/db/schema/`. Built so far: sign-in tables, `rate_limit`, `profile_images`, `messes`, `memberships`, `join_requests`, `audit_log`, `meals`, `bazar_trips`, `bazar_items`, `bazar_duties`, `deposits`, `bills`, `bill_shares`, `fixed_bills`, `rents`, `push_devices`, `reminder_settings` and `reminders_sent`. `months` and `month_results` are planned.

| Table | Purpose | Key columns |
|---|---|---|
| user, session, account, verification | Sign-in | Defined by the auth library, plus a unique username |
| rate_limit | Counts login tries, to slow down guessing | Defined by the auth library |
| messes | One mess, and which money parts it uses | name, uses_bills, uses_deposits |
| memberships | Who lives where, and when | mess_id, user_id, role, joined_on, left_on |
| profile_images | Uploaded profile pictures, one per person. `user.image` says which picture to show | user_id, mime_type, bytes |
| join_requests | People waiting for a manager's answer, deleted once answered | mess_id, user_id |
| months | One accounting month | mess_id, starts_on, manager_id, closed_at |
| meals | Days someone changed. No row means lunch and dinner, no guests | membership_id, date, lunch, dinner, guest_lunch, guest_dinner |
| bazar_trips | One shopping trip | mess_id, date, shopper_id, paid_from, created_by |
| bazar_items | Lines of a trip | trip_id, position, category, name, amount_paisa, quantity_milli |
| bazar_duties | Whose turn it is to do the bazar | mess_id, date, membership_id |
| deposits | Money put in by members, without own-pocket bazar | mess_id, membership_id, date, amount_paisa, created_by |
| push_devices | Phones and computers with reminders on | user_id, endpoint, p256dh, auth, lang |
| reminder_settings | Which reminders a person wants. No row means all | user_id, meals, bazar |
| reminders_sent | Stops the same reminder going out twice. Cleared after a week | user_id, kind, date |
| rents | Each person's rent from a month on | membership_id, from_month, amount_paisa |
| fixed_bills | A bill that repeats from a month on, until a later row changes it | mess_id, kind, name, from_month, amount_paisa |
| bills, bill_shares | Wi-Fi, electricity, salary and so on | mess_id, kind, name, date, amount_paisa, paid_by, created_by / bill_id, membership_id, amount_paisa |
| month_results | Frozen result for each member at closing | month_id, membership_id, meals, meal_cost_paisa, balance_paisa |
| audit_log | Who changed what | mess_id, actor_id, action, before, after, created_at |

Rules:

- Money is an integer number of paisa. Never use floats.
- Quantities are thousandths of the category's unit, so 2.5 kg is 2500.
- Bazar and bills a member paid are never copied into `deposits`. The hisab reads them where they are, so the two can't disagree.
- Entries belong to the month of their date.
- Meals are whole numbers.
- Meal and bazar dates are `date`. "Today" is always the date in Asia/Dhaka.
- Totals are calculated from entries, not stored, until a month is closed.
- `meals` is unique on (membership_id, date).
- The database itself allows only one active mess per person and one active manager per mess.
- Members who leave are marked with `left_on`, not deleted, so old months stay correct.
- A deleted account with mess history keeps its `user` row with only the name. The email and username are replaced by random ones.
