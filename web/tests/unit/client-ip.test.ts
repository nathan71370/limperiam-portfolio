import { describe, expect, it } from "vitest";
import { clientIpHeaders, extractClientIp } from "@/lib/client-ip";

const h = (values: Record<string, string>) => new Headers(values);

describe("extractClientIp", () => {
  it("prefers cf-connecting-ip", () => {
    expect(
      extractClientIp(
        h({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "10.0.0.1" }),
      ),
    ).toBe("203.0.113.7");
  });

  it("falls back to the first x-forwarded-for hop", () => {
    expect(
      extractClientIp(h({ "x-forwarded-for": "198.51.100.9, 10.0.0.1" })),
    ).toBe("198.51.100.9");
  });

  it("accepts IPv6", () => {
    expect(extractClientIp(h({ "cf-connecting-ip": "2001:db8::1" }))).toBe(
      "2001:db8::1",
    );
  });

  it("returns null when nothing usable is present", () => {
    expect(extractClientIp(h({}))).toBeNull();
    expect(extractClientIp(h({ "cf-connecting-ip": "evil value" }))).toBeNull();
  });
});

describe("clientIpHeaders", () => {
  it("builds the header for the API", () => {
    expect(clientIpHeaders(h({ "cf-connecting-ip": "203.0.113.7" }))).toEqual({
      "X-Client-IP": "203.0.113.7",
    });
  });

  it("is empty when the address is unknown", () => {
    expect(clientIpHeaders(h({}))).toEqual({});
  });
});
