// Calendar dates as YYYY-MM-DD text, so they sort and compare correctly as they are.

const at = (date: string) => new Date(`${date}T00:00:00Z`);

export function isDate(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(+at(text)) && at(text).toISOString().startsWith(text);
}

export function addDays(date: string, days: number): string {
  const d = at(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Every date from `from` to `to`, both included. Empty if `to` is earlier. */
export function eachDay(from: string, to: string): string[] {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
  return days;
}

/** Moves a YYYY-MM month by a number of months. */
export function addMonths(month: string, count: number): string {
  const d = at(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + count);
  return d.toISOString().slice(0, 7);
}

export function lastDayOf(month: string): string {
  return addDays(`${addMonths(month, 1)}-01`, -1);
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(at(date));
}
