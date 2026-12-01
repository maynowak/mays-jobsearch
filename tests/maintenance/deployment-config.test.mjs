// JM-MAINTENANCE-VERCEL-02B — deployment filter verification.
//
// Read-only checks for the approved policy (P1/P2): the `git.deploymentEnabled`
// map must match the reviewed configuration exactly, unrelated vercel.json
// sections must stay untouched, and the branch resolution must follow Vercel's
// documented semantics:
//   - unspecified branches default to `true`
//   - a branch matching multiple rules deploys if at least one rule is `true`
//   - patterns use minimatch syntax (`*` within a segment, `**` across segments)
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const config = JSON.parse(readFileSync(join(ROOT, "vercel.json"), "utf8"));

/**
 * Minimal, documented subset of minimatch used by this repository's rules:
 * `*` matches any characters except `/`, `**` matches any characters
 * (including `/`). Everything else is matched literally.
 */
function globToRegExp(glob) {
  let out = "^";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === "*") {
      if (glob[i + 1] === "*") {
        out += ".*";
        i++;
      } else {
        out += "[^/]*";
      }
    } else if ("\\^$.|?+()[]{}".includes(char)) {
      out += `\\${char}`;
    } else {
      out += char;
    }
  }
  return new RegExp(`${out}$`);
}

function matches(branch, glob) {
  return globToRegExp(glob).test(branch);
}

export function deploymentEnabled(branch, rules) {
  const matching = Object.entries(rules).filter(([glob]) => matches(branch, glob));
  if (matching.length === 0) return true; // documented default
  return matching.some(([, enabled]) => enabled); // any `true` wins
}

describe("vercel.json — deployment filter configuration", () => {
  it("disables automatic deployments for docs and release-notes branches only", () => {
    expect(config.git?.deploymentEnabled).toEqual({
      main: true,
      "docs/**": false,
      "release-notes/**": false,
    });
  });

  it("uses boolean values for every branch rule", () => {
    for (const [glob, enabled] of Object.entries(config.git.deploymentEnabled)) {
      expect(typeof glob).toBe("string");
      expect(typeof enabled).toBe("boolean");
    }
  });

  it("preserves all unrelated vercel.json configuration", () => {
    expect(Object.keys(config).sort()).toEqual(["crons", "functions", "git", "headers", "redirects", "rewrites"]);
    expect(config.functions).toEqual({ "api/**/*.mjs": { maxDuration: 60 } });
    expect(config.crons).toEqual([{ path: "/api/cron/digest", schedule: "0 7 * * *" }]);
    expect(config.headers).toHaveLength(10);
    expect(config.headers.every((entry) => entry.source && Array.isArray(entry.headers))).toBe(true);
    expect(config.redirects).toEqual([{ source: "/api/ris/router", destination: "/404", permanent: false }]);
    expect(config.rewrites).toHaveLength(19);
    expect(config.rewrites.every((entry) => entry.source && entry.destination)).toBe(true);
  });

  it("does not introduce an Ignored Build Step or preview disabling", () => {
    expect(config.ignoreCommand).toBeUndefined();
    expect(config.git?.deploymentEnabled).not.toBe(false);
  });
});

describe("branch resolution (Vercel semantics)", () => {
  const rules = config.git.deploymentEnabled;
  const resolve = (branch) => deploymentEnabled(branch, rules);

  it("deploys main (explicitly enabled)", () => {
    expect(resolve("main")).toBe(true);
  });

  it("deploys unspecified feature branches", () => {
    expect(resolve("feature/jm-maintenance-01")).toBe(true);
    expect(resolve("feature/jm-release-management-01")).toBe(true);
    expect(resolve("fix/jm-application-save-ux-01")).toBe(true);
  });

  it("does not deploy documentation branches", () => {
    expect(resolve("docs/jm-release-docs-consolidation-02")).toBe(false);
    expect(resolve("docs/x/y")).toBe(false);
    expect(resolve("release-notes/2026-12")).toBe(false);
  });

  it("keeps plain branch names without a slash enabled", () => {
    expect(resolve("docs")).toBe(true); // `docs/**` requires a segment after `docs/`
    expect(resolve("release-notes")).toBe(true);
  });

  it("follows the documented overlap rule: any matching true wins", () => {
    const overlap = { "experiment-*": false, "*-dev": true };
    expect(deploymentEnabled("experiment-my-branch-dev", overlap)).toBe(true);
    expect(deploymentEnabled("experiment-my-branch", overlap)).toBe(false);
    expect(deploymentEnabled("feature-dev", overlap)).toBe(true);
    expect(deploymentEnabled("unrelated", overlap)).toBe(true); // default
  });

  it("applies the repository rules to overlapping names", () => {
    expect(resolve("docs/main")).toBe(false); // only docs/** matches
    expect(resolve("release-notes/docs/report")).toBe(false);
    expect(resolve("feature/docs/main")).toBe(true); // feature/** unspecified
  });
});
