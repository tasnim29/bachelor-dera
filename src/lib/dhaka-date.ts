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
