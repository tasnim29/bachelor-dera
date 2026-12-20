export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_RULE = "3 to 20 letters, numbers or _ (no spaces)";

/** Accepts "@Ghum_Pagol" and returns "ghum_pagol", or null if it can't be a username. */
export function parseUsername(input: string): string | null {
  const name = input.trim().replace(/^@/, "").toLowerCase();
  return /^[a-z0-9_]{3,20}$/.test(name) ? name : null;
}
