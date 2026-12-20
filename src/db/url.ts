/** Hosted databases add "channel_binding" to their address, which our driver would pass on as an unknown setting. */
export function databaseUrl(address: string): string {
  const url = new URL(address);
  url.searchParams.delete("channel_binding");
  return url.href;
}
