import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const publicPages = [
  "public/ki-jobsuche/index.html",
  "public/job-matching/index.html",
  "public/bewerbungsverwaltung/index.html",
  "public/lebenslauf-analyse/index.html",
  "public/ats-analyse/index.html",
  "public/datenschutz/index.html",
  "public/impressum/index.html",
  "public/datenschutzprinzipien/index.html",
];
const parse = (html: string) => new DOMParser().parseFromString(html, "text/html");

describe("public favicon consistency", () => {
  it("ships a real ICO and the existing briefcase SVG", () => {
    const ico = readFileSync(resolve(root, "public/favicon.ico"));
    expect([...ico.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, index) => {
      const width = ico[6 + index * 16];
      return width === 0 ? 256 : width;
    }).sort((a, b) => a - b);
    expect(sizes).toEqual([16, 32, 48, 64]);
    expect(ico.length).toBeGreaterThan(1000);
    const svg = readFileSync(resolve(root, "public/favicon.svg"), "utf8");
    expect(svg).toContain("<svg");
    expect(svg).toContain("💼");
    expect(svg).not.toContain("href=");
    expect(svg).not.toContain("<image");
  });

  it.each(["index.html", "app.html", ...publicPages])(
    "declares both root-relative icon formats exactly once on %s",
    (page) => {
    const doc = parse(readFileSync(resolve(root, page), "utf8"));
    const icons = [...doc.querySelectorAll('link[rel="icon"]')];
    expect(icons).toHaveLength(2);
    expect(icons.map((icon) => icon.getAttribute("href")).sort()).toEqual([
      "/favicon.ico",
      "/favicon.svg",
    ]);
    expect(icons.find((icon) => icon.getAttribute("href") === "/favicon.ico")?.getAttribute("sizes")).toBe("any");
    expect(icons.find((icon) => icon.getAttribute("href") === "/favicon.svg")?.getAttribute("type")).toBe("image/svg+xml");
    expect(doc.documentElement.innerHTML).not.toContain("data:image/svg+xml");
  });

  it("keeps icon references on direct public subpage HTML", () => {
    for (const page of publicPages) {
      const html = readFileSync(resolve(root, page), "utf8");
      expect(html).toContain('href="/favicon.ico"');
      expect(html).toContain('href="/favicon.svg"');
    }
  });
});
