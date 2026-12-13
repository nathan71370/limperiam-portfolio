import { describe, expect, it } from "vitest";
import { pickLang } from "@/content/i18n";

describe("pickLang", () => {
  it("picks French for a French browser", () => {
    expect(pickLang("fr-FR,fr;q=0.9,en;q=0.8")).toBe("fr");
  });
  it("picks English when it comes first", () => {
    expect(pickLang("en-GB,en;q=0.9,fr;q=0.8")).toBe("en");
  });
  it("skips languages the site does not have", () => {
    expect(pickLang("de-DE,de;q=0.9,fr;q=0.5")).toBe("fr");
  });
  it("falls back to English", () => {
    expect(pickLang("")).toBe("en");
    expect(pickLang("es-ES,es;q=0.9")).toBe("en");
  });
});
