import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();
const CSS_PATH = resolve(ROOT, "src/career-dashboard-themes.css");
const CSS = readFileSync(CSS_PATH, "utf8");
const CSS_NO_COMMENTS = CSS.replace(/\/\*[\s\S]*?\*\//g, "");

const THEME_IDS = [
  "premium-light",
  "premium-indigo",
  "premium-light-2.5d",
  "premium-dark",
] as const;

const OWNER_IDENTITY_TOKENS: Readonly<Record<string, string>> = {
  "cd-opportunity": "#0a84ff",
  "cd-status-prep": "#8b5cf6",
  "cd-status-applied": "#10b981",
  "cd-status-waiting": "#f59e0b",
  "cd-status-interview": "#facc15",
  "cd-status-offer": "#c9992a",
  "cd-status-rejected": "#b46a38",
  "cd-status-withdrawn": "#64748b",
};

const GOLD_GRADIENT =
  "linear-gradient(140deg, #fff7d0 0%, #f1d36a 27%, #c9992a 55%, #fff0a9 72%, #8b6316 100%)";
const GOLD_STOPS = ["#fff7d0", "#f1d36a", "#c9992a", "#fff0a9", "#8b6316"] as const;
const STATUS_KEYS = ["prep", "applied", "waiting", "interview", "offer", "rejected", "withdrawn"] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function themeBlock(theme: (typeof THEME_IDS)[number]): string {
  const pattern = new RegExp(
    `\\.career-dashboard\\[data-career-theme="${escapeRegExp(theme)}"\\]\\s*\\{([^}]*)\\}`,
    "m",
  );
  const match = CSS_NO_COMMENTS.match(pattern);
  if (!match) throw new Error(`missing root block for theme ${theme}`);
  return match[1];
}

function token(block: string, name: string): string {
  const match = block.match(new RegExp(`--${escapeRegExp(name)}:\\s*([^;]+);`));
  return match ? match[1].trim() : "";
}

function hexColor(value: string): string | null {
  const match = value.match(/#[0-9a-fA-F]{6}/);
  return match ? match[0].toLowerCase() : null;
}

/* -------------------------------------------------------------------------- */
/* Minimal CSS block scanner: collects every non-at-rule selector prelude.     */
/* @media blocks are scanned recursively, @keyframes are skipped.             */
/* -------------------------------------------------------------------------- */
function collectSelectorPreludes(css: string): string[] {
  const out: string[] = [];
  const scan = (start: number, end: number): void => {
    let index = start;
    let preludeStart = start;
    while (index < end) {
      const char = css[index];
      if (char === "{") {
        const prelude = css.slice(preludeStart, index).trim();
        let depth = 1;
        let cursor = index + 1;
        while (cursor < end && depth > 0) {
          if (css[cursor] === "{") depth += 1;
          else if (css[cursor] === "}") depth -= 1;
          cursor += 1;
        }
        if (prelude.startsWith("@")) {
          if (/^@(media|supports)\b/.test(prelude)) scan(index + 1, cursor - 1);
        } else if (prelude.length > 0) {
          out.push(prelude);
        }
        index = cursor;
        preludeStart = cursor;
      } else if (char === "}") {
        index += 1;
        preludeStart = index;
      } else {
        index += 1;
      }
    }
  };
  scan(0, css.length);
  return out;
}

function splitSelectorList(prelude: string): string[] {
  const selectors: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of prelude) {
    if (char === "(") depth += 1;
    if (char === ")") depth -= 1;
    if (char === "," && depth === 0) {
      selectors.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) selectors.push(current.trim());
  return selectors;
}

function relativeLuminance(hex: string): number {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) =>
    parseInt(value.slice(offset, offset + 2), 16) / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe("Career Dashboard theme contract — theme roots and owner palette", () => {
  it("declares exactly the four approved theme root selectors with theme tokens", () => {
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      expect(block).toContain("--cd-bg:");
      expect(block).toContain("--cd-text:");
      expect(block).toContain("--cd-panel-bg:");
      expect(block).toContain("background: var(--cd-bg);");
      expect(block).toContain("color: var(--cd-text);");
    }
    const rootSelectors = CSS_NO_COMMENTS.match(
      /^\.career-dashboard\[data-career-theme="[^"]+"\]\s*\{/gm,
    );
    expect(rootSelectors).toHaveLength(4);
  });

  it("keeps the exact owner identity palette in every theme", () => {
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      for (const [tokenName, expected] of Object.entries(OWNER_IDENTITY_TOKENS)) {
        const value = token(block, tokenName);
        expect(hexColor(value), `${theme} ${tokenName}`).toBe(expected);
      }
      for (const stop of GOLD_STOPS) {
        expect(CSS.toLowerCase()).toContain(stop);
      }
      expect(token(block, "cd-gold-gradient")).toBe(GOLD_GRADIENT);
      expect(token(block, "cd-gold-gradient")).toContain("#fff7d0");
      expect(token(block, "cd-gold-gradient")).toContain("#f1d36a");
      expect(token(block, "cd-gold-gradient")).toContain("#c9992a");
      expect(token(block, "cd-gold-gradient")).toContain("#fff0a9");
      expect(token(block, "cd-gold-gradient")).toContain("#8b6316");
      expect(token(block, "cd-copper-gradient")).toContain("#d0935d");
      expect(token(block, "cd-copper-gradient")).toContain("#a86437");
      expect(token(block, "cd-copper-gradient")).toContain("#73401f");
      expect(token(block, "cd-source-1")).toMatch(/#[0-9a-f]{6}/);
      expect(token(block, "cd-source-5")).toMatch(/#[0-9a-f]{6}/);
    }
  });

  it("keeps AA text variants as hex tokens in every theme", () => {
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      for (const status of STATUS_KEYS) {
        expect(hexColor(token(block, `cd-status-${status}-text`)), `${theme} status ${status}`).toMatch(
          /^#[0-9a-f]{6}$/,
        );
        expect(hexColor(token(block, `cd-panel-status-${status}-text`)), `${theme} panel ${status}`).toMatch(
          /^#[0-9a-f]{6}$/,
        );
      }
      expect(hexColor(token(block, "cd-opportunity-text"))).toMatch(/^#[0-9a-f]{6}$/);
      expect(hexColor(token(block, "cd-panel-opportunity-text"))).toMatch(/^#[0-9a-f]{6}$/);
      expect(hexColor(token(block, "cd-gold-text"))).toMatch(/^#[0-9a-f]{6}$/);
      expect(hexColor(token(block, "cd-gold-label"))).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("meets WCAG AA on solid text/surface token pairs (method: WCAG relative luminance)", () => {
    // Documented limitation: many surfaces are gradients (--cd-panel-bg,
    // --cd-rejection-bg, --cd-gold-gradient, hero/kpi gradients), so exact
    // automated contrast for those is not possible without rendered pixels.
    // This test verifies the solid text/surface pairs and asserts the AA
    // variant tokens exist for gradient surfaces (above).
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      const surface = hexColor(token(block, "cd-surface-solid"));
      const text = hexColor(token(block, "cd-text"));
      expect(surface, `${theme} surface solid`).toMatch(/^#[0-9a-f]{6}$/);
      expect(text, `${theme} text`).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrastRatio(text as string, surface as string)).toBeGreaterThanOrEqual(4.5);
      for (const status of STATUS_KEYS) {
        const statusText = hexColor(token(block, `cd-status-${status}-text`));
        expect(statusText, `${theme} status ${status} text`).toMatch(/^#[0-9a-f]{6}$/);
        expect(
          contrastRatio(statusText as string, surface as string),
          `${theme} status ${status} text contrast`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe("Career Dashboard theme contract — accessibility and responsive rules", () => {
  it("defines focus-visible outlines for all themes and the switcher", () => {
    expect(CSS_NO_COMMENTS).toContain(":focus-visible");
    expect(CSS_NO_COMMENTS).toMatch(
      /:focus-visible[^{]*\{[^}]*outline:\s*3px solid var\(--cd-focus/,
    );
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard-theme-switcher :focus-visible");
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard__donut-seg:focus-visible");
  });

  it("disables animations/transitions for prefers-reduced-motion", () => {
    const index = CSS_NO_COMMENTS.indexOf("@media (prefers-reduced-motion: reduce)");
    expect(index).toBeGreaterThan(-1);
    const reduced = CSS_NO_COMMENTS.slice(index);
    expect(reduced).toContain("animation: none !important;");
    expect(reduced).toContain("transition: none !important;");
    expect(reduced).toContain("scroll-behavior: auto !important;");
    expect(reduced).toContain(".career-dashboard-theme-switcher");
  });

  it("provides responsive breakpoints (900px, 760px, 480px) and >=44px touch targets in CSS", () => {
    expect(CSS_NO_COMMENTS).toContain("@media (max-width: 900px)");
    expect(CSS_NO_COMMENTS).toContain("@media (max-width: 760px)");
    expect(CSS_NO_COMMENTS).toContain("@media (max-width: 480px)");
    expect(CSS_NO_COMMENTS).toMatch(/min-height:\s*44px/);
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard-theme-switcher__trigger");
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard-theme-switcher__option");
    // Touch-target is static CSS only; jsdom cannot measure layout sizes.
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard-theme-switcher__trigger\s*\{[^}]*min-height:\s*44px/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard-theme-switcher__option\s*\{[^}]*min-height:\s*44px/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard-theme-switcher__trigger,\s*\.career-dashboard-theme-switcher__option\s*\{\s*min-height:\s*44px;/,
    );
    expect(CSS_NO_COMMENTS).toContain('[role="button"]');
  });

  it("keeps the design theme control as an independent right-aligned, wrapping control", () => {
    const switcherSlot = CSS_NO_COMMENTS.match(
      /\.career-dashboard\[data-career-theme\] \.career-dashboard__switcher-slot\s*\{([^}]*)\}/,
    );
    expect(switcherSlot).not.toBeNull();
    expect(switcherSlot?.[1]).toMatch(/margin-left:\s*auto;/);
    expect(switcherSlot?.[1]).toMatch(/min-height:\s*44px;/);

    const actions = CSS_NO_COMMENTS.match(
      /\.career-dashboard\[data-career-theme\] \.career-dashboard__actions\s*\{([^}]*)\}/,
    );
    expect(actions?.[1]).toMatch(/flex-wrap:\s*wrap;/);
    expect(actions?.[1]).toMatch(/justify-content:\s*flex-end;/);

    // Narrow breakpoints stack controls and keep the switcher usable (44px).
    const narrow = CSS_NO_COMMENTS.match(
      /@media \(max-width: 900px\)\s*\{\s*\.career-dashboard\[data-career-theme\] \.career-dashboard__actions\s*\{[^}]*\}[\s\S]*?\.career-dashboard__switcher-slot\s*\{([^}]*)\}/,
    );
    expect(narrow?.[1]).toMatch(/margin-left:\s*0;/);
    expect(narrow?.[1]).toMatch(/min-height:\s*44px;/);
  });

  it("styles the compact, recessed copper rejection panel", () => {
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard__rejection-panel");
    expect(CSS_NO_COMMENTS).toContain("min-height: 108px");
    expect(CSS_NO_COMMENTS).toContain("align-self: end");
    expect(CSS_NO_COMMENTS).toContain(".career-dashboard__size-chip");
    expect(CSS).toMatch(/~50\s*%/);
    expect(CSS_NO_COMMENTS).toContain("background: var(--cd-rejection-bg);");
    expect(CSS_NO_COMMENTS).toContain("box-shadow: var(--cd-rejection-shadow);");
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      expect(token(block, "cd-rejection-shadow")).toContain("inset 0 2px 6px");
      expect(token(block, "cd-rejection-bg")).toContain("linear-gradient");
      expect(hexColor(token(block, "cd-rejection-text"))).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

describe("Career Dashboard theme contract — scope isolation (no global leakage)", () => {
  it("has only selectors scoped to a theme root or the switcher; no :root/html/body/bare universal rule", () => {
    expect(CSS_NO_COMMENTS).not.toMatch(/:root(?![-_a-zA-Z0-9])/);
    expect(CSS_NO_COMMENTS).not.toMatch(/(^|})\s*\*\s*[{,]/m);

    const preludes = collectSelectorPreludes(CSS_NO_COMMENTS);
    expect(preludes.length).toBeGreaterThan(150);
    const selectors = preludes.flatMap(splitSelectorList);
    expect(selectors.length).toBeGreaterThan(300);
    const unscoped = selectors.filter(
      (selector) =>
        !(
          selector.startsWith(".career-dashboard") ||
          selector.startsWith(":where(.career-dashboard") ||
          selector.startsWith(".career-dashboard-theme-switcher")
        ),
    );
    expect(unscoped).toEqual([]);

    for (const selector of selectors) {
      // No top-level bare universal selector (scoped descendants like
      // ".career-dashboard-theme-switcher *" are allowed and still scoped).
      expect(selector.startsWith("*")).toBe(false);
      // No selector segment targeting html/body/:root directly.
      const segments = selector.split(/[\s>+~]+/);
      for (const segment of segments) {
        expect(/^(html|body|:root)(?=$|[.:#\[])/.test(segment)).toBe(false);
      }
    }
  });

  it("uses only --cd-* custom properties on theme roots and switcher styles", () => {
    for (const theme of THEME_IDS) {
      const block = themeBlock(theme);
      const declarations = Array.from(block.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)).map(
        (match) => match[1],
      );
      expect(declarations.length).toBeGreaterThan(20);
      expect(declarations.every((name) => name.startsWith("--cd-"))).toBe(true);
    }
  });
});

describe("Career Dashboard theme contract — WG-C part 1 hierarchy, data quality and sources", () => {
  it("sets the owner type hierarchy for the h4 dashboard title and h5 panel/data-quality titles with responsive steps", () => {
    expect(CSS_NO_COMMENTS).toContain("font-size: clamp(20px, 2.2vw, 22px);");
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__head h4,[\s\S]*?font-size:\s*clamp\(20px,\s*2\.2vw,\s*22px\)/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__panel-head h5[\s\S]*?font-size:\s*clamp\(16px,\s*1\.5vw,\s*18px\)/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__dq-title\s*\{[^}]*font-size:\s*clamp\(16px,\s*1\.5vw,\s*18px\)/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /@media \(max-width: 480px\)\s*\{[\s\S]*?career-dashboard__head h4[\s\S]*?font-size:\s*20px;/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /@media \(max-width: 480px\)\s*\{[\s\S]*?career-dashboard__dq-title[\s\S]*?font-size:\s*16px;/,
    );
  });

  it("styles data quality as an independent full-width group with non-color-alone tone marks", () => {
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__data-quality\s*\{[^}]*grid-column:\s*1 \/ -1/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__data-quality\s*\{[^}]*border:\s*1\.5px solid var\(--cd-border\)/,
    );
    expect(CSS_NO_COMMENTS).toMatch(/\.career-dashboard__dq-group\s*\{[^}]*list-style:\s*none/);
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__dq-pill\s*\{[^}]*white-space:\s*normal/,
    );
    expect(CSS_NO_COMMENTS).toContain('[data-tone="check"]');
    expect(CSS_NO_COMMENTS).toContain('[data-tone="notice"]');
    expect(CSS_NO_COMMENTS).toContain('[data-tone="warn"]');
    expect(CSS_NO_COMMENTS).toContain('[data-tone="neutral"]');
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__dq-pill\[data-tone="warn"\] > i\s*\{[^}]*background:\s*var\(--cd-status-rejected\)/,
    );
  });

  it("styles localized source rows by kind and stacks tracks cleanly on narrow screens", () => {
    expect(CSS_NO_COMMENTS).toContain('[data-source-kind="unknown"]');
    expect(CSS_NO_COMMENTS).toMatch(
      /\.career-dashboard__source-row\s*\{[^}]*grid-template-columns:\s*minmax\(96px, 160px\)/,
    );
    expect(CSS_NO_COMMENTS).toMatch(
      /@media \(max-width: 480px\)\s*\{[\s\S]*?\.career-dashboard__source-row\s*\{[^}]*grid-template-areas:\s*"name val"[\s\S]*?"track track"/,
    );
  });
});

describe("Career Dashboard theme contract — stylesheet links", () => {
  it("links career-dashboard-themes.css after styles.css in app.html and index.html", () => {
    for (const htmlFile of ["app.html", "index.html"]) {
      const html = readFileSync(resolve(ROOT, htmlFile), "utf8");
      const stylesIndex = html.indexOf('href="/src/styles.css"');
      const themesIndex = html.indexOf('href="/src/career-dashboard-themes.css"');
      expect(stylesIndex, `${htmlFile} styles.css link`).toBeGreaterThan(-1);
      expect(themesIndex, `${htmlFile} career-dashboard-themes.css link`).toBeGreaterThan(-1);
      expect(themesIndex, `${htmlFile} themes after styles`).toBeGreaterThan(stylesIndex);
      expect(html).toMatch(
        /<link\s+rel="stylesheet"\s+href="\/src\/career-dashboard-themes\.css"\s*\/?>/,
      );
    }
  });

  it("links career-dashboard-themes.css after styles.css in the deterministic e2e harness", () => {
    const html = readFileSync(resolve(ROOT, "tests/e2e/career-dashboard-harness.html"), "utf8");
    const stylesIndex = html.indexOf('href="/src/styles.css"');
    const themesIndex = html.indexOf('href="/src/career-dashboard-themes.css"');
    expect(stylesIndex).toBeGreaterThan(-1);
    expect(themesIndex).toBeGreaterThan(stylesIndex);
  });
});
