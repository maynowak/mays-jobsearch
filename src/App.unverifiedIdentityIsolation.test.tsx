import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

// JM-RELEASE-2.18.0-R05-FINISH: unverified authenticated profiles must not
// share in-memory HR/Career state, even when `iss`/`sub` are missing.
const authState = vi.hoisted(() => ({
  current: {
    isLoading: false,
    error: undefined as Error | undefined,
    isAuthenticated: false,
    user: undefined as
      | {
          access_token?: string;
          profile?: Record<string, unknown>;
        }
      | undefined,
    signinRedirect: vi.fn(),
    signoutRedirect: vi.fn(),
  },
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState.current,
}));

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
  return {
    ...actual,
    fetchJobs: vi.fn(async () => ({ jobs: [] })),
    fetchMatches: vi.fn(async () => ({ matches: [] })),
    fetchModels: vi.fn(),
    fetchModel: vi.fn(),
    createProfile: vi.fn(),
    analyzeATS: vi.fn(),
  };
});

import App from "./App";
import { LangProvider } from "./i18n";
import { __resetModelsCacheForTests } from "./hooks/useAvailableModels";

const syntheticProfileName = "Synthetic Career Profile A";
const syntheticHrDraft = "Synthetic HR draft account A";

function setAuthProfile(profile: Record<string, unknown> | undefined) {
  authState.current = {
    ...authState.current,
    isLoading: false,
    error: undefined,
    isAuthenticated: Boolean(profile),
    user: profile ? { access_token: "synthetic-access-token", profile } : undefined,
  };
}

async function renderAt(path: string) {
  window.history.pushState({}, "", path);
  const view = render(
    <LangProvider>
      <App />
    </LangProvider>
  );
  return view;
}

async function createSyntheticCareerAndHrDraft() {
  // Career data: one local manual search profile.
  fireEvent.click(screen.getByRole("button", { name: "Job-Präferenzen" }));
  fireEvent.click(screen.getByRole("button", { name: "Neues Suchprofil" }));
  fireEvent.change(screen.getByLabelText("Profilname"), {
    target: { value: syntheticProfileName },
  });
  fireEvent.change(screen.getByLabelText("Skills / Keywords"), {
    target: { value: "Synthetic Skill" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Für diese Sitzung speichern" }));
  await waitFor(() => expect(screen.getByText("Profil für diese Sitzung gespeichert.")).toBeTruthy());
  expect(screen.getByText(syntheticProfileName)).toBeTruthy();

  // HR draft: local in-memory recruiting field.
  fireEvent.click(screen.getByRole("button", { name: "Einstellungen" }));
  fireEvent.click(screen.getByRole("radio", { name: /Personalwesen \(HR\)/ }));
  await waitFor(() =>
    expect(document.querySelector('[data-workspace-mode="HR"]')).not.toBeNull()
  );
  const sectionSelect = document.querySelector<HTMLSelectElement>(
    "#hr-dashboard-section-select"
  );
  expect(sectionSelect).not.toBeNull();
  fireEvent.change(sectionSelect!, { target: { value: "recruiting" } });
  const titleInput = document.querySelector<HTMLInputElement>(
    '[data-hr-module="recruiting"] input'
  );
  expect(titleInput).not.toBeNull();
  fireEvent.change(titleInput!, { target: { value: syntheticHrDraft } });
  expect(screen.getByDisplayValue(syntheticHrDraft)).toBeTruthy();
}

function expectIsolatedAfterTransition() {
  // HR mode must reset to the safe Career default and the old HR draft must be gone.
  expect(document.querySelector('[data-workspace-mode="CAREER"]')).not.toBeNull();
  expect(screen.queryByDisplayValue(syntheticHrDraft)).toBeNull();
  expect(document.body.textContent).not.toContain(syntheticHrDraft);

  // Career manual profile must be gone as well.
  fireEvent.click(screen.getByRole("button", { name: "Job-Präferenzen" }));
  expect(screen.queryByText(syntheticProfileName)).toBeNull();
  expect(document.body.textContent).not.toContain(syntheticProfileName);
}

function rerenderApp(view: ReturnType<typeof render>) {
  view.rerender(
    <LangProvider>
      <App />
    </LangProvider>
  );
}

beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("mj-lang", "de");
  window.history.pushState({}, "", "/profil");
  authState.current.isAuthenticated = false;
  authState.current.user = undefined;
  vi.mocked((await import("./api")).fetchModels).mockResolvedValue({
    models: [{ id: "model-x", name: "Model X" }],
    defaultModel: "model-x",
    fallbackModel: null,
    recommendedModel: null,
  });
  __resetModelsCacheForTests();
  Object.defineProperty(window, "scrollTo", { value: vi.fn(), configurable: true });
  globalThis.fetch = vi.fn(
    async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({}),
      }) as unknown as Response
  ) as unknown as typeof fetch;
});

afterEach(() => {
  cleanup();
  window.history.pushState({}, "", "/");
  vi.clearAllMocks();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("AUTH_IDENTITY_ISOLATION_CONTRACT — unverified authenticated profiles", () => {
  const scenarios = [
    {
      label: "verified account switch",
      from: { iss: "https://issuer.example.invalid", sub: "synthetic-user-a" },
      to: { iss: "https://issuer.example.invalid", sub: "synthetic-user-b" },
    },
    {
      label: "missing iss (two different sub claims)",
      from: { sub: "synthetic-user-a" },
      to: { sub: "synthetic-user-b" },
    },
    {
      label: "missing sub (two different issuer-only profiles)",
      from: { iss: "https://issuer.example.invalid", email: "a@example.invalid" },
      to: { iss: "https://issuer.example.invalid", email: "b@example.invalid" },
    },
    {
      label: "missing iss and sub (two different unverified profiles)",
      from: { email: "a@example.invalid", name: "Synthetic User A" },
      to: { email: "b@example.invalid", name: "Synthetic User B" },
    },
  ] as const;

  it.each(scenarios)(
    "$label isolates HR draft and Career data without unauthorized API/storage writes",
    async ({ from, to }) => {
      const storageWrites: Array<{ scope: "local" | "session"; key: string; value: string }> = [];
      const originalSetItem = Storage.prototype.setItem;
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
        this: Storage,
        key: string,
        value: string
      ) {
        const scope = this === window.localStorage ? "local" : "session";
        storageWrites.push({ scope, key, value });
        return originalSetItem.call(this, key, value);
      });

      setAuthProfile({ ...from });
      const view = await renderAt("/profil");
      await createSyntheticCareerAndHrDraft();

      const apiCallsBefore = vi.mocked(globalThis.fetch).mock.calls.length;

      setAuthProfile({ ...to });
      rerenderApp(view);

      await waitFor(expectIsolatedAfterTransition);

      // No API requests during an unverified/verified switch, especially no writes.
      expect(vi.mocked(globalThis.fetch).mock.calls.length).toBe(apiCallsBefore);
      const allApiCalls = vi.mocked(globalThis.fetch).mock.calls;
      expect(
        allApiCalls.some(([, init]) =>
          ["POST", "PUT", "PATCH", "DELETE"].includes(String(init?.method ?? "GET").toUpperCase())
        )
      ).toBe(false);

      // Only existing UI preferences and the session-only Career context for a
      // verified identity are permitted. Unverified profiles must never write
      // recovery/CV/HR/Career payloads or an unverified career-context key.
      const fromRecord = from as Record<string, unknown>;
      const verifiedFrom =
        typeof fromRecord.iss === "string" && typeof fromRecord.sub === "string";
      const isAllowedStorageWrite = (entry: { scope: "local" | "session"; key: string }): boolean => {
        if (entry.scope === "local") {
          return (
            entry.key === "mj-lang" ||
            entry.key === "mj-may-help-open" ||
            entry.key === "tour-01a-banner-expanded"
          );
        }
        if (
          entry.key.startsWith("mays.career-context.session.v1:") &&
          !entry.key.includes("auth:unverified")
        ) {
          return true;
        }
        // Only a verified starting session may use the existing session-only
        // recovery namespace; unverified profiles must never write it.
        return (
          verifiedFrom &&
          entry.key.startsWith("mays.session-recovery.v1:") &&
          !entry.key.includes("auth:unverified")
        );
      };
      const disallowedWrites = storageWrites
        .filter((entry) => !isAllowedStorageWrite(entry))
        .map((entry) => `${entry.scope}:${entry.key}`);
      expect(disallowedWrites).toEqual([]);
      for (const entry of storageWrites) {
        expect(entry.key).not.toContain("auth:unverified");
      }
      for (const store of [localStorage, sessionStorage]) {
        for (const key of Object.keys(store)) {
          expect(key).not.toContain("auth:unverified");
          const stored = store.getItem(key) ?? "";
          expect(stored).not.toContain(syntheticHrDraft);
          expect(stored).not.toContain(syntheticProfileName);
          expect(stored).not.toContain("Synthetic Skill");
        }
      }
      expect(JSON.stringify(Object.keys(localStorage))).not.toMatch(/recovery|cv-lists|application/i);
      expect(JSON.stringify(Object.keys(sessionStorage))).not.toMatch(/cv-lists|application/i);
      if (!verifiedFrom) {
        expect(storageWrites.some((entry) => entry.key.startsWith("mays.session-recovery.v1:"))).toBe(false);
      }
    }
  );

  it("logout and re-login with a missing-claim profile does not resurrect HR or Career data", async () => {
    setAuthProfile({ email: "a@example.invalid", name: "Synthetic User A" });
    const view = await renderAt("/profil");
    await createSyntheticCareerAndHrDraft();

    authState.current = {
      ...authState.current,
      isAuthenticated: false,
      user: undefined,
    };
    rerenderApp(view);
    await waitFor(() => expect(screen.getByText("Du bist nicht angemeldet.")).toBeTruthy());

    setAuthProfile({ email: "a@example.invalid", name: "Synthetic User A" });
    rerenderApp(view);
    await waitFor(() => expect(document.querySelector('[data-workspace-mode="CAREER"]')).not.toBeNull());
    expect(screen.queryByDisplayValue(syntheticHrDraft)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Job-Präferenzen" }));
    expect(screen.queryByText(syntheticProfileName)).toBeNull();
    // Only the existing guest Career context key (if written while logged out)
    // may remain; no unverified identity context or synthetic data may persist.
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store)) {
        expect(key).not.toContain("auth:unverified");
        expect(store.getItem(key) ?? "").not.toContain(syntheticHrDraft);
        expect(store.getItem(key) ?? "").not.toContain(syntheticProfileName);
        expect(store.getItem(key) ?? "").not.toContain("Synthetic Skill");
      }
    }
    expect(
      Object.keys(sessionStorage).every(
        (key) =>
          key === "mj-lang" ||
          key === "mj-may-help-open" ||
          key === "mays.career-context.session.v1:anonymous"
      )
    ).toBe(true);
    expect(JSON.stringify(Object.keys(localStorage))).not.toContain("mj-cv-lists");
  });
});
