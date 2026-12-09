import { describe, expect, it } from "vitest";
import {
  contentSecurityPolicy,
  securityHeaders,
} from "@/lib/security-headers";

describe("securityHeaders", () => {
  const headers = Object.fromEntries(
    securityHeaders(false).map((h) => [h.key, h.value]),
  );

  it("sets the baseline headers", () => {
    expect(headers["Strict-Transport-Security"]).toMatch(/^max-age=\d+$/);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Content-Security-Policy"]).toBeDefined();
  });
});

describe("contentSecurityPolicy", () => {
  it("forbids framing, plugins and foreign form targets", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("default-src 'self'");
  });

  it("allows eval only in development", () => {
    expect(contentSecurityPolicy(false)).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy(true)).toContain("unsafe-eval");
  });
});
