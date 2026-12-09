import { describe, expect, it } from "vitest";
import { httpUrlOrNull, renderMarkdown } from "@/lib/safe-content";

describe("renderMarkdown", () => {
  it("renders ordinary Markdown", async () => {
    const html = await renderMarkdown("# Title\n\nSome **bold** text.\n\n- a\n- b");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<li>a</li>");
  });

  it("keeps http links and marks them noopener", async () => {
    const html = await renderMarkdown("[site](https://example.com)");
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it("strips script tags and event handlers", async () => {
    const html = await renderMarkdown(
      'Hi <script>alert(1)</script><img src="https://example.com/x.png" onerror="alert(1)">',
    );
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).toContain('src="https://example.com/x.png"');
  });

  it("drops javascript: links", async () => {
    const html = await renderMarkdown("[x](javascript:alert(1))");
    expect(html).not.toContain("javascript:");
  });

  it("strips iframes and inline styles", async () => {
    const html = await renderMarkdown(
      '<iframe src="https://example.com"></iframe><p style="position:fixed">x</p>',
    );
    expect(html).not.toContain("<iframe");
    expect(html).not.toContain("style=");
  });
});

describe("httpUrlOrNull", () => {
  it("keeps http and https links", () => {
    expect(httpUrlOrNull("https://example.com")).toBe("https://example.com");
    expect(httpUrlOrNull("http://example.com")).toBe("http://example.com");
  });

  it("rejects other schemes and empty values", () => {
    expect(httpUrlOrNull("javascript:alert(1)")).toBeNull();
    expect(httpUrlOrNull("data:text/html,x")).toBeNull();
    expect(httpUrlOrNull("")).toBeNull();
    expect(httpUrlOrNull(null)).toBeNull();
  });
});
