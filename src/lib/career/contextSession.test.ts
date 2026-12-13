import { beforeEach, describe, expect, it } from "vitest";
import { clearCareerContextSession, readCareerContextSession, writeCareerContextSession } from "./contextSession";
import { createCareerContext } from "./knowledge";

function context() {
  const base = createCareerContext({ documentId: "session-test", asOf: "2026-12-13" });
  return {
    ...base,
    sources: [{ id: "src-user", type: "user_statement" as const, label: "Synthetic", synthetic: true, sensitivity: "personal" as const }],
    facts: [{ id: "fact-1", category: "skill" as const, statement: "TypeScript", evidenceStatus: "self_reported" as const, sourceIds: ["src-user"], reviewStatus: "pending_user_review" as const, synthetic: true }],
  };
}

describe("career context session persistence", () => {
  beforeEach(() => sessionStorage.clear());
  it("roundtrips a valid context in the same tab", () => {
    writeCareerContextSession("profile-a", context());
    expect(readCareerContextSession("profile-a")?.facts[0]?.statement).toBe("TypeScript");
  });
  it("clears invalid or version-mismatched data", () => {
    sessionStorage.setItem("mays.career-context.session.v1", JSON.stringify({ format: "mays.career-context", schemaVersion: 999 }));
    expect(readCareerContextSession("profile-a")).toBeNull();
    expect(sessionStorage.getItem("mays.career-context.session.v1")).toBeNull();
  });
  it("clears explicitly", () => {
    writeCareerContextSession("profile-a", context());
    clearCareerContextSession("profile-a");
    expect(readCareerContextSession("profile-a")).toBeNull();
  });
});
