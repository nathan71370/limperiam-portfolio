import "server-only";

export type NewMessage = {
  name: string;
  email: string;
  subject?: string;
  message: string;
};

type Env = Record<string, string | undefined>;

/**
 * Tells an outside service (n8n, a chat bot…) that a contact message arrived,
 * by POSTing it as JSON to CONTACT_WEBHOOK_URL. Does nothing when the variable
 * is not set. Never throws and never waits more than a few seconds: the
 * message is already stored, the visitor must not see an error because the
 * notification failed.
 */
export async function notifyNewMessage(
  msg: NewMessage,
  env: Env = process.env,
  send: typeof fetch = fetch,
): Promise<boolean> {
  const url = env.CONTACT_WEBHOOK_URL;
  if (!url) return false;
  try {
    const res = await send(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.CONTACT_WEBHOOK_TOKEN
          ? { Authorization: `Bearer ${env.CONTACT_WEBHOOK_TOKEN}` }
          : {}),
      },
      body: JSON.stringify({
        name: msg.name,
        email: msg.email,
        subject: msg.subject ?? "",
        message: msg.message,
      }),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) console.error(`contact webhook answered ${res.status}`);
    return res.ok;
  } catch (err) {
    console.error("contact webhook failed", err instanceof Error ? err.message : err);
    return false;
  }
}
