/** Next.js runs this once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startReminders } = await import("@/features/reminders/timer");
    startReminders();
  }
}
