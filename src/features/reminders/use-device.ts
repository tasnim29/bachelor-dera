"use client";

import { useEffect, useState } from "react";
import { removeDeviceAction, saveDeviceAction } from "./actions";
import { useT } from "@/lib/i18n/client";

/**
 * - "install": an iPhone or iPad, where the site must be on the home screen first
 * - "blocked": the person said no in the browser, and only they can undo that
 */
export type DeviceState = "checking" | "unsupported" | "install" | "blocked" | "off" | "on";

const register = () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });

async function currentSubscription() {
  if (!("serviceWorker" in navigator)) return null;
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager?.getSubscription()) ?? null;
}

async function read(): Promise<DeviceState> {
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    return apple ? "install" : "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  return (await currentSubscription()) ? "on" : "off";
}

const toBase64 = (buffer: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer(0))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const save = (subscription: PushSubscription) =>
  saveDeviceAction({
    endpoint: subscription.endpoint,
    p256dh: toBase64(subscription.getKey("p256dh")),
    auth: toBase64(subscription.getKey("auth")),
  });

/** Saves this device again, so its reminders come in the language that was just chosen. */
export async function refreshDevice() {
  const subscription = await currentSubscription();
  if (subscription) await save(subscription);
}

/** Stops reminders on this device. Also used when logging out, so they don't go to the next person. */
export async function turnOffDevice() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await removeDeviceAction(subscription.endpoint);
  await subscription.unsubscribe();
}

/** Stops reminders on this device once the account itself is gone. */
export async function forgetDevice() {
  await (await currentSubscription())?.unsubscribe();
}

/** Whether this phone or computer gets reminders, and how to change that. */
export function useDevice(publicKey: string) {
  const t = useT();
  const [state, setState] = useState<DeviceState>("checking");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let current = true;
    read().then(
      (now) => current && setState(now),
      () => current && setState("unsupported"),
    );
    return () => {
      current = false;
    };
  }, []);

  async function run(job: () => Promise<void>) {
    setPending(true);
    setProblem(null);
    try {
      await job();
      setState(await read());
    } catch {
      setProblem(t("That didn't work. Check your internet and try again."));
      setState(await read().catch(() => "unsupported" as const));
    } finally {
      setPending(false);
    }
  }

  const turnOn = () =>
    run(async () => {
      if ((await Notification.requestPermission()) !== "granted") return;
      await register();
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey,
      });
      if (await save(subscription).catch(() => false)) return;
      await subscription.unsubscribe();
      throw new Error("not saved");
    });

  return { state, problem, pending, turnOn, turnOff: () => run(turnOffDevice), endpoint: async () => (await currentSubscription())?.endpoint };
}
