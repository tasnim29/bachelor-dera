import { useCallback } from "react";
import { useLang } from "./lang";
import { syncReminders } from "./reminders";
import { useSession } from "./session";

/** Sets the reminders again after a change, so a meal turned off gets no reminder. */
export function useResync() {
  const { call } = useSession();
  const { lang } = useLang();
  return useCallback(() => {
    syncReminders((path) => call(path), lang);
  }, [call, lang]);
}
