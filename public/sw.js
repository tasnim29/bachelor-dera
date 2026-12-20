// Runs in the browser even when the site is closed. It only shows reminders and opens the right page.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  const { title = "Bachelor Dera", body, url = "/", tag } = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // Makes a sound again even when it replaces an older reminder.
      renotify: Boolean(tag),
      silent: false,
      vibrate: [200, 100, 200],
      icon: "/icon-192.png",
      badge: "/badge.png",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url ?? "/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      if (!open) return self.clients.openWindow(url);
      const focused = await open.focus();
      return focused.navigate(url).catch(() => self.clients.openWindow(url));
    })(),
  );
});
