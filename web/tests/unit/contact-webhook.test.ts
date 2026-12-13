import { describe, expect, it, vi } from "vitest";
import { notifyNewMessage } from "@/lib/contact-webhook";

const msg = { name: "Ada", email: "ada@example.com", message: "Hello there, a question." };
const ok = () => vi.fn(async () => new Response(null, { status: 200 }));

describe("notifyNewMessage", () => {
  it("does nothing without a webhook URL", async () => {
    const send = ok();
    expect(await notifyNewMessage(msg, {}, send as unknown as typeof fetch)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("posts the message with the bearer token", async () => {
    const send = ok();
    const env = { CONTACT_WEBHOOK_URL: "http://hook.test/x", CONTACT_WEBHOOK_TOKEN: "s3cret" };
    expect(await notifyNewMessage(msg, env, send as unknown as typeof fetch)).toBe(true);
    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://hook.test/x");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer s3cret");
    expect(JSON.parse(init.body as string)).toEqual({ ...msg, subject: "" });
  });

  it("swallows a failing webhook", async () => {
    const env = { CONTACT_WEBHOOK_URL: "http://hook.test/x" };
    const down = vi.fn(async () => { throw new Error("down"); });
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await notifyNewMessage(msg, env, down as unknown as typeof fetch)).toBe(false);
    const refused = vi.fn(async () => new Response(null, { status: 403 }));
    expect(await notifyNewMessage(msg, env, refused as unknown as typeof fetch)).toBe(false);
    errors.mockRestore();
  });
});
