// Pure, and shared by the server, the website and the mobile app.
import { addMonths } from "@/lib/dates";

/** The manager can pick a last day back to the start of last month, for someone who moved out before anyone noted it. */
export const earliestLastDay = (today: string) => `${addMonths(today.slice(0, 7), -1)}-01`;
