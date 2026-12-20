/** Next.js runs this once when the server starts. */
export async function register() {
  // On Vercel no server stays on, so its scheduler calls /api/reminders instead.
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.VERCEL) {
    const { startReminders } = await import("@/features/reminders/timer");
    startReminders();
  }
}
