import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { createCareerContext } from "../lib/career/knowledge";
import {
  careerContextSessionKey,
  clearCareerContextSession,
  readCareerContextSession,
  writeCareerContextSession,
} from "../lib/career/contextSession";

const IDENTITY_A = "iss-a|sub-a";
const IDENTITY_B = "iss-b|sub-b";

function validContext() {
  return {
    ...createCareerContext({ documentId: "r02-identity", language: "de", asOf: "2026-12-13" }),
    kind: "context" as const,
    reviewStatus: "accepted" as const,
    sources: [
      { id: "src-user", type: "cv" as const, label: "Eigene Angabe", synthetic: true, sensitivity: "personal" as const, referenceId: "cvref01" },
    ],
    facts: [
      {
        id: "fact-personal",
        category: "skill" as const,
        statement: "Persönliche Qualifikation",
        evidenceStatus: "self_reported" as const,
        sourceIds: ["src-user"],
        reviewStatus: "accepted" as const,
        synthetic: true,
      },
    ],
  };
}

function renderSection(profileKey: string) {
  const repository = createSessionApplicationRepository({ initial: [] });
  return (
    <LangProvider>
      <ApplicationsSection
        repository={repository}
        storageMode="session"
        isAuthenticated
        authProfileKey={profileKey}
      />
    </LangProvider>
  );
}

describe("R02 — career context is bound to the identity", () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.setItem("mj-lang", "de"); });
  afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear(); });

  it("keeps the facts of identity A and never restores them for identity B", () => {
    // Identity A: a valid context with one personal fact.
    writeCareerContextSession(IDENTITY_A, validContext() as never);
    expect(readCareerContextSession(IDENTITY_A)?.facts).toHaveLength(1);

    const { rerender } = render(renderSection(IDENTITY_A));
    expect(readCareerContextSession(IDENTITY_A)?.facts).toHaveLength(1);

    // Identity switch including a React remount.
    rerender(renderSection(IDENTITY_B));

    expect(sessionStorage.getItem(careerContextSessionKey(IDENTITY_A))).toBeNull();
    expect(readCareerContextSession(IDENTITY_A)).toBeNull();
    expect(readCareerContextSession(IDENTITY_B)?.facts ?? []).toHaveLength(0);
  });

  it("R02: a real React key remount does not restore identity A", () => {
    writeCareerContextSession(IDENTITY_A, validContext() as never);
    const repository = createSessionApplicationRepository({ initial: [] });
    const mount = (profileKey: string, reactKey: string) => (
      <LangProvider>
        <ApplicationsSection
          key={`REACT KEY REMOUNT-${reactKey}`}
          repository={repository}
          storageMode="session"
          isAuthenticated
          authProfileKey={profileKey}
        />
      </LangProvider>
    );
    const { rerender } = render(mount(IDENTITY_A, "a"));
    expect(readCareerContextSession(IDENTITY_A)?.facts).toHaveLength(1);

    // Different React key => unmount + fresh mount for identity B.
    rerender(mount(IDENTITY_B, "b"));
    expect(readCareerContextSession(IDENTITY_A)).toBeNull();
    expect(readCareerContextSession(IDENTITY_B)?.facts ?? []).toHaveLength(0);
  });

  it("does not restore identity A after a reload of identity B", () => {
    writeCareerContextSession(IDENTITY_A, validContext() as never);
    const { unmount } = render(renderSection(IDENTITY_B));
    unmount();

    // Reload: a fresh mount for B must not see A's data.
    render(renderSection(IDENTITY_B));
    expect(readCareerContextSession(IDENTITY_B)?.facts ?? []).toHaveLength(0);
    expect(sessionStorage.getItem(careerContextSessionKey(IDENTITY_A))).toBeNull();
  });

  it("clears every career context of the tab on logout", () => {
    writeCareerContextSession(IDENTITY_A, validContext() as never);
    writeCareerContextSession(IDENTITY_B, validContext() as never);
    clearCareerContextSession();
    expect(sessionStorage.getItem(careerContextSessionKey(IDENTITY_A))).toBeNull();
    expect(sessionStorage.getItem(careerContextSessionKey(IDENTITY_B))).toBeNull();
  });
});

describe("AUTH_IDENTITY_ISOLATION_CONTRACT", () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.setItem("mj-lang", "de"); });
  afterEach(() => { cleanup(); sessionStorage.clear(); localStorage.clear(); vi.restoreAllMocks(); });

  it("never writes the previous identity's career context under the new identity key during an identity switch", () => {
    writeCareerContextSession(IDENTITY_A, validContext() as never);
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    const { rerender } = render(renderSection(IDENTITY_A));
    setItemSpy.mockClear();

    rerender(renderSection(IDENTITY_B));

    const keyB = careerContextSessionKey(IDENTITY_B);
    for (const [key, value] of setItemSpy.mock.calls) {
      if (key === keyB) {
        expect(String(value)).not.toContain("Persönliche Qualifikation");
      }
    }
    expect(readCareerContextSession(IDENTITY_A)).toBeNull();
    expect(readCareerContextSession(IDENTITY_B)?.facts ?? []).toHaveLength(0);
  });
});
