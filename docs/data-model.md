# Data model

Tables are added phase by phase in `src/db/schema/`. Built so far: sign-in tables, `messes`, `memberships`, `join_requests` and `audit_log`. The rest is planned.

| Table | Purpose | Key columns |
|---|---|---|
| user, session, account, verification | Sign-in | Defined by the auth library, plus a unique username |
| messes | One mess | name (phase 3 adds meal_cutoff and meal values) |
| memberships | Who lives where, and when | mess_id, user_id, role, joined_on, left_on |
| profile_images | Uploaded profile pictures, one per person. `user.image` says which picture to show | user_id, mime_type, bytes |
| join_requests | People waiting for a manager's answer, deleted once answered | mess_id, user_id |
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
- The database itself allows only one active mess per person and one active manager per mess.
- Members who leave are marked with `left_on`, not deleted, so old months stay correct.
