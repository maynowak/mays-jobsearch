import { describe, expect, it } from "vitest";
import { injectBingVerification } from "./bingVerification";

const html = "<html><head><title>x</title></head><body></body></html>";

describe("injectBingVerification", () => {
  it("injects the verification meta only into the landing index.html", () => {
    const result = injectBingVerification(html, "abc123", "/index.html");
    expect(result).toContain('<meta name="msvalidate.01" content="abc123" />');
  });

  it("does not inject into app.html or without a token", () => {
    expect(injectBingVerification(html, "abc123", "/app.html")).toBe(html);
    expect(injectBingVerification(html, "", "/index.html")).toBe(html);
    expect(injectBingVerification(html, undefined, "/index.html")).toBe(html);
  });

  it("is idempotent and escapes attribute characters", () => {
    const once = injectBingVerification(html, 'a"b&c', "/index.html");
    expect(once).toContain('content="a&quot;b&amp;c"');
    expect(injectBingVerification(once, "other", "/index.html")).toBe(once);
  });
});
