// What one person eats on one day. Shared by the server and the screens.

export type Day = { lunch: boolean; dinner: boolean; guestLunch: number; guestDinner: number };
export type Change = Partial<Day>;

export const MAX_GUESTS = 20;
/** How far ahead meals can be planned. */
export const PLAN_DAYS = 60;

export const USUAL_DAY: Day = { lunch: true, dinner: true, guestLunch: 0, guestDinner: 0 };

export const lunches = (day: Day) => Number(day.lunch) + day.guestLunch;
export const dinners = (day: Day) => Number(day.dinner) + day.guestDinner;
export const mealCount = (day: Day) => lunches(day) + dinners(day);
