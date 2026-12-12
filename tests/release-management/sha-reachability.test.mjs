// JM-REL-02 — SHA-token reachability regression suite.
//
// The release index must be deterministic across checkouts: a commit that only
// exists as a dangling object in one clone must not be reported as "resolved",
// otherwise a fresh CI checkout drifts against the committed index.
import { afterEach, describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { createFixture } from "./fixture-root.mjs";
import { classifyShaTokens, stableStringify } from "../../scripts/release-management/lib/index-core.mjs";

const fixtures = [];
afterEach(() => {
  while (fixtures.length) fixtures.pop().cleanup();
});

function gitFixtureWithDanglingCommit() {
  const created = createFixture();
  fixtures.push(created);
  const run = (command) => execSync(command, { cwd: created.root, encoding: "utf8" }).trim();
  run("git init -q && git config user.email test@example.test && git config user.name Test && git add -A && git commit -qm one");
  run("git commit -q --allow-empty -m two");
  const dangling = run("git rev-parse HEAD");
  const reachable = run("git rev-parse HEAD~1");
  run("git reset -q --hard HEAD~1");
  // The object still exists locally, but no ref reaches it any more.
  expect(run(`git cat-file -t ${dangling}`)).toBe("commit");
  return { created, dangling, reachable };
}

describe("SHA-token classification is ref-based and deterministic", () => {
  it("treats a dangling commit as unresolved", () => {
    const { created, dangling } = gitFixtureWithDanglingCommit();
    const result = classifyShaTokens(`- Head-SHA: \`${dangling}\`\n`, created.root);
    expect(result.unresolved.map((entry) => entry.token)).toContain(dangling);
  });

  it("treats a reachable commit as resolved", () => {
    const { created, reachable } = gitFixtureWithDanglingCommit();
    const result = classifyShaTokens(`- Head-SHA: \`${reachable}\`\n`, created.root);
    expect(result.unresolved.map((entry) => entry.token)).not.toContain(reachable);
  });

  it("reuses recorded evidence when the object is pruned (independent A/B)", () => {
    const { created, dangling } = gitFixtureWithDanglingCommit();
    const text = `- Head-SHA: \`${dangling}\`\n`;
    const evidence = { [dangling]: "crossRepoRis" };
    const before = classifyShaTokens(text, created.root, { evidence });
    expect(before.crossRepoRis.map((entry) => entry.token)).toContain(dangling);
    expect(before.unresolved).toEqual([]);

    execSync("git reflog expire --expire=now --all && git gc --prune=now", {
      cwd: created.root,
      encoding: "utf8",
    });
    let pruned = false;
    try {
      execSync(`git cat-file -e ${dangling}`, { cwd: created.root, stdio: "ignore" });
    } catch {
      pruned = true;
    }
    expect(pruned).toBe(true);

    const after = classifyShaTokens(text, created.root, { evidence });
    expect(after.crossRepoRis.map((entry) => entry.token)).toContain(dangling);
    expect(after.unresolved).toEqual([]);
    expect(stableStringify(after.evidence)).toBe(stableStringify(before.evidence));
  });

  it("matches evidence context on exact token boundaries", () => {
    const text = [
      "- Longer token: `abcdef12`",
      "- Shorter token: `abcdef1`",
    ].join("\n");
    const result = classifyShaTokens(text, process.cwd(), {
      evidence: { abcdef1: "crossRepoRis", abcdef12: "crossRepoRis" },
    });
    const short = result.crossRepoRis.find((entry) => entry.token === "abcdef1");
    expect(short.context).toContain("Shorter token");
  });
});
