"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { requireUser } from "@/features/auth/session";
import { getActionT } from "@/lib/i18n/action";
import { sendPush } from "./push";
import { removeDevice, saveDevice, saveSettings, sendTest, type Device, type Settings } from "./service";

const endpoint = z.url().max(1000);
const key = z.string().min(1).max(200);

/** Each returns whether it worked. */
export async function saveDeviceAction(device: Device): Promise<boolean> {
  const user = await requireUser();
  const input = z.object({ endpoint, p256dh: key, auth: key }).safeParse(device);
  return input.success && saveDevice(db, user.id, input.data, (await getActionT()).lang);
}

export async function removeDeviceAction(address: string): Promise<boolean> {
  const user = await requireUser();
  const input = endpoint.safeParse(address);
  if (input.success) await removeDevice(db, user.id, input.data);
  return input.success;
}

export async function sendTestAction(address: string): Promise<boolean> {
  const user = await requireUser();
  const input = endpoint.safeParse(address);
  return input.success && sendTest(db, user.id, input.data, sendPush);
}

export async function saveReminderSettingsAction(change: Partial<Settings>): Promise<boolean> {
  const user = await requireUser();
  const input = z.object({ meals: z.boolean(), bazar: z.boolean() }).partial().safeParse(change);
  if (!input.success || !Object.keys(input.data).length) return false;
  await saveSettings(db, user.id, input.data);
  refresh();
  return true;
}
