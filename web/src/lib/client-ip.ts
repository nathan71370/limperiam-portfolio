/** Header the API reads to rate-limit and log by visitor address. */
export const CLIENT_IP_HEADER = "X-Client-IP";

type HeaderReader = { get(name: string): string | null };

/**
 * Address of the visitor as seen by the edge.
 * Cloudflare sets `cf-connecting-ip`; otherwise take the first hop of
 * `x-forwarded-for`. Returns null when neither is usable.
 */
export function extractClientIp(headers: HeaderReader): string | null {
  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const raw of candidates) {
    const value = raw?.trim();
    // Loose shape check only (IPv4 / IPv6 characters); the API validates it.
    if (value && value.length <= 45 && /^[0-9a-fA-F:.]+$/.test(value)) {
      return value;
    }
  }
  return null;
}

/** Headers to add to an API call so the API knows who the visitor is. */
export function clientIpHeaders(headers: HeaderReader): Record<string, string> {
  const ip = extractClientIp(headers);
  return ip ? { [CLIENT_IP_HEADER]: ip } : {};
}
