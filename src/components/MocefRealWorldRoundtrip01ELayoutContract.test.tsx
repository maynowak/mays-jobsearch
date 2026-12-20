import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * JM-MOCEF-REAL-WORLD-ROUNDTRIP-01E (correction round 1) — CSS contract for
 * the four confirmed visual blockers. Pure stylesheet assertions: no rendering,
 * no API, no MOCEF logic. Guards the responsive rules against being dropped or
 * accidentally widened back to the broken behaviour.
 */
const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

describe("01E — privacy consent facts stack on tablet (768px)", () => {
  it("collapses the three fact columns from 920px down", () => {
    expect(css).toMatch(
      /@media \(max-width: 920px\)\s*\{\s*\.privacy-consent-area__facts\s*\{\s*grid-template-columns:\s*1fr;\s*\}\s*\}/,
    );
  });

  it("keeps the desktop 3-column grid for wide viewports", () => {
    expect(css).toMatch(
      /\.privacy-consent-area__facts\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\);/,
    );
  });

  it("wraps dt/dd values inside their column so nothing overlaps", () => {
    expect(css).toMatch(
      /\.privacy-consent-area__facts dt,\s*\.privacy-consent-area__facts dd\s*\{\s*min-width:\s*0;\s*overflow-wrap:\s*anywhere;/,
    );
  });

  it("leaves the existing <=720px action and technical-list rules intact", () => {
    const mobileBlock =
      /@media \(max-width: 720px\)\s*\{[\s\S]*?\.privacy-consent-area__actions \.btn-ghost,[\s\S]*?width:\s*100%;[\s\S]*?justify-content:\s*center;/;
    expect(css).toMatch(mobileBlock);
    expect(css).toMatch(
      /@media \(max-width: 720px\)\s*\{[\s\S]*?\.privacy-consent-area__technical dl\s*\{\s*grid-template-columns:\s*1fr;/,
    );
  });
});

describe("01E — dashboard sidebar labels stay inside their pill", () => {
  it("tightens the scoped navigation button at <=900px without mid-word breaks", () => {
    const tabletRule =
      /@media \(max-width: 900px\)\s*\{\s*\.layout-profile-command \.ui-dashboard-navigation__button\s*\{[^}]*padding:\s*8px 6px;[^}]*gap:\s*2px;[^}]*flex-wrap:\s*wrap;[^}]*justify-content:\s*center;[^}]*text-align:\s*center;[^}]*overflow-wrap:\s*normal;[^}]*word-break:\s*normal;[^}]*font-size:\s*0\.84rem;[^}]*line-height:\s*1\.2;/;
    expect(css).toMatch(tabletRule);
  });

  it("keeps the base min-width guard scoped to the profile sidebar", () => {
    expect(css).toMatch(
      /\.layout-profile-command \.ui-dashboard-navigation__button\s*\{\s*min-width:\s*0;\s*\}/,
    );
    expect(css).toMatch(/\.layout-profile-command \.aurora-sidebar-item\s*\{\s*min-width:\s*0;/);
  });

  it("preserves the 44px touch target on the navigation button", () => {
    expect(css).toMatch(/\.ui-dashboard-navigation__button\s*\{\s*min-height:\s*44px;/);
  });
});

describe("01E — mobile applications area pills clear the burger", () => {
  it("reserves burger clearance for the pill row at <=700px", () => {
    expect(css).toMatch(/\.applications-areas\s*\{\s*padding-right:\s*52px;/);
  });

  it("keeps the 44px pill touch target", () => {
    expect(css).toMatch(/\.applications-area-button\s*\{[^}]*min-height:\s*44px;/);
  });
});

describe("01E — disabled MOCEF confirmation buttons are visibly disabled", () => {
  it("reduces opacity, desaturates and removes the shadow on disabled controls", () => {
    const disabledRule =
      /\.mocef-workspace \.btn-ghost:disabled,\s*\.mocef-workspace \.letter-btn:disabled,\s*\.mocef-preview button:disabled\s*\{\s*opacity:\s*0\.45;\s*cursor:\s*not-allowed;\s*filter:\s*saturate\(0\.55\);\s*box-shadow:\s*none;\s*transform:\s*none;/;
    expect(css).toMatch(disabledRule);
  });

  it("suppresses the hover/active lift for disabled controls only", () => {
    expect(css).toMatch(/\.mocef-workspace \.letter-btn:disabled:hover,/);
    expect(css).toMatch(/\.mocef-preview button:disabled:hover,/);
    // Enabled buttons keep their existing hover lift.
    expect(css).toMatch(/\.letter-btn:hover,[\s\S]*?transform: translateY\(-2px\);/);
  });
});
