const format = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The calendar date in Bangladesh, as YYYY-MM-DD. */
export function dhakaDate(now: Date = new Date()): string {
  return format.format(now);
}

const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", hourCycle: "h23" });

/** The hour of the day in Bangladesh, 0 to 23. */
export function dhakaHour(now: Date = new Date()): number {
  return Number(hour.format(now));
}
