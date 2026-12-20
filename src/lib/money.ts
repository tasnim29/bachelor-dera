// All money is stored and calculated as whole paisa (1 taka = 100 paisa).

/** Turns ১২৩ into 123, for people typing on a Bangla keyboard. */
export const latinDigits = (text: string) =>
  text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));

/** Parses user input such as "120" or "1,250.50". Returns null if it isn't a valid amount. */
export function parseTaka(input: string): number | null {
  const value = latinDigits(input).trim().replaceAll(",", "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(value)) return null;
  const [taka, paisa = ""] = value.split(".");
  return Number(taka) * 100 + Number(paisa.padEnd(2, "0"));
}

/** Formats paisa as taka with South Asian grouping, e.g. 12345650 -> "৳1,23,456.50". */
export function formatTaka(paisa: number): string {
  const digits = paisa % 100 === 0 ? 0 : 2;
  const amount = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.abs(paisa) / 100);
  return `${paisa < 0 ? "-" : ""}৳${amount}`;
}
