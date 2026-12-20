# Data model (planned)

Tables are added phase by phase in `src/db/schema/`. Nothing here exists in code yet.

| Table | Purpose | Key columns |
|---|---|---|
| user, session, account | Sign-in | Defined by the auth library |
| messes | One mess | name, join_code, meal_cutoff, meal values |
| memberships | Who lives where, and when | mess_id, user_id, joined_on, left_on |
| months | One accounting month | mess_id, starts_on, manager_id, closed_at |
| meals | One row per member per day | month_id, membership_id, date, breakfast, lunch, dinner, guest counts |
| bazar_trips | One shopping trip | month_id, date, shopper_id, paid_from |
| bazar_items | Lines of a trip | trip_id, category, name, amount_paisa |
| deposits | Money put in by members | month_id, membership_id, date, amount_paisa |
| bills, bill_shares | Rent, Wi-Fi, salary and so on | month_id, title, amount_paisa / membership_id, amount_paisa |
| month_results | Frozen result for each member at closing | month_id, membership_id, meals, meal_cost_paisa, balance_paisa |
| audit_log | Who changed what | mess_id, actor_id, action, before, after, created_at |

Rules:

- Money is an integer number of paisa. Never use floats.
- Meal quantities are `numeric(5,2)`.
- Meal and bazar dates are `date`. Cutoffs are evaluated in Asia/Dhaka.
- Totals are calculated from entries, not stored, until a month is closed.
- `meals` is unique on (membership_id, date).
- Members who leave are marked with `left_on`, not deleted, so old months stay correct.
