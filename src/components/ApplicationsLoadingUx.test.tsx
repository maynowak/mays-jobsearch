import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import { createSessionApplication, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { ApplicationRepositoryError, type ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";

const job: ApplicationJobReferenceV1 = {
  jobId: "job-loading-ux",
  title: "Loading UX Testrolle",
  companyName: "Beispiel GmbH",
  location: ["Berlin"],
  source: ["arbeitsagentur"],
  originalUrl: "https://example.invalid/job",
};

function application(localId = "app-loading-ux"): SessionApplicationV1 {
  return createSessionApplication({
    localId,
    now: "2026-12-03T09:00:00.000Z",
    coverLetter: "Bewerbungstext",
    job,
  });
}

function repositoryWithList(list: ApplicationRepository["list"]): ApplicationRepository {
  return { list } as unknown as ApplicationRepository;
}

function renderSection(repository: ApplicationRepository) {
  return render(
    <LangProvider>
      <ApplicationsSection repository={repository} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("JM-UX-01 applications loading states", () => {
  it("shows a skeleton and status before the initial list resolves, and only then an empty state", async () => {
    let resolveList!: (page: { items: SessionApplicationV1[]; nextCursor: null }) => void;
    const repository = repositoryWithList(
      vi.fn(
        () =>
          new Promise<{ items: SessionApplicationV1[]; nextCursor: null }>((resolve) => {
            resolveList = resolve;
          })
      )
    );

    renderSection(repository);

    expect(screen.getByText("Bewerbungen werden geladen…")).toBeInTheDocument();
    expect(document.querySelectorAll(".applications-skeleton__card")).toHaveLength(3);
    expect(screen.queryByText("Noch keine Bewerbungen")).not.toBeInTheDocument();

    resolveList({ items: [], nextCursor: null });

    await screen.findByText("Noch keine Bewerbungen");
  });

  it("keeps loaded applications visible while refreshing", async () => {
    let resolveRefresh!: (page: { items: SessionApplicationV1[]; nextCursor: null }) => void;
    const list = vi
      .fn<ApplicationRepository["list"]>()
      .mockResolvedValueOnce({ items: [application()], nextCursor: null })
      .mockImplementationOnce(
        () =>
          new Promise<{ items: SessionApplicationV1[]; nextCursor: null }>((resolve) => {
            resolveRefresh = resolve;
          })
      );

    const repository = repositoryWithList(list);

    function Harness() {
      const [refreshToken, setRefreshToken] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Aktualisieren
          </button>
          <ApplicationsSection repository={repository} refreshToken={refreshToken} />
        </>
      );
    }

    render(
      <LangProvider>
        <Harness />
      </LangProvider>
    );

    await screen.findByText("Loading UX Testrolle");
    fireEvent.click(screen.getByRole("button", { name: "Aktualisieren" }));

    expect(await screen.findByText("Bewerbungen werden aktualisiert…")).toBeInTheDocument();
    expect(screen.getAllByText("Loading UX Testrolle").length).toBeGreaterThan(0);
    expect(screen.queryByText("Noch keine Bewerbungen")).not.toBeInTheDocument();

    resolveRefresh({ items: [], nextCursor: null });

    await screen.findByText("Noch keine Bewerbungen");
  });

  it("shows a retryable error instead of an empty state when the initial list fails", async () => {
    const list = vi
      .fn<ApplicationRepository["list"]>()
      .mockRejectedValueOnce(new ApplicationRepositoryError("offline", "unavailable"))
      .mockResolvedValueOnce({ items: [], nextCursor: null });
    const repository = repositoryWithList(list);

    renderSection(repository);

    expect(await screen.findByText("Bewerbungen konnten nicht geladen werden")).toBeInTheDocument();
    expect(screen.queryByText("Noch keine Bewerbungen")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Erneut laden" }));

    await screen.findByText("Noch keine Bewerbungen");
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  });

  it("keeps data visible and explains a failed refresh", async () => {
    const list = vi
      .fn<ApplicationRepository["list"]>()
      .mockResolvedValueOnce({ items: [application()], nextCursor: null })
      .mockRejectedValueOnce(new ApplicationRepositoryError("offline", "unavailable"));
    const repository = repositoryWithList(list);

    function Harness() {
      const [refreshToken, setRefreshToken] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Aktualisieren
          </button>
          <ApplicationsSection repository={repository} refreshToken={refreshToken} />
        </>
      );
    }

    render(
      <LangProvider>
        <Harness />
      </LangProvider>
    );

    await screen.findByText("Loading UX Testrolle");
    fireEvent.click(screen.getByRole("button", { name: "Aktualisieren" }));

    expect(
      await screen.findByText(
        "Die Aktualisierung ist fehlgeschlagen. Bereits geladene Bewerbungen bleiben sichtbar."
      )
    ).toBeInTheDocument();
    expect(screen.getAllByText("Loading UX Testrolle").length).toBeGreaterThan(0);
    expect(screen.queryByText("Noch keine Bewerbungen")).not.toBeInTheDocument();
  });

  it("uses the refresh wording, not the initial error, when a confirmed empty list refresh fails", async () => {
    const list = vi
      .fn<ApplicationRepository["list"]>()
      .mockResolvedValueOnce({ items: [], nextCursor: null })
      .mockRejectedValueOnce(new ApplicationRepositoryError("offline", "unavailable"));
    const repository = repositoryWithList(list);

    function Harness() {
      const [refreshToken, setRefreshToken] = useState(0);
      return (
        <>
          <button type="button" onClick={() => setRefreshToken((token) => token + 1)}>
            Aktualisieren
          </button>
          <ApplicationsSection repository={repository} refreshToken={refreshToken} />
        </>
      );
    }

    render(
      <LangProvider>
        <Harness />
      </LangProvider>
    );

    await screen.findByText("Noch keine Bewerbungen");
    fireEvent.click(screen.getByRole("button", { name: "Aktualisieren" }));

    expect(
      await screen.findByText(
        "Die Aktualisierung ist fehlgeschlagen. Bereits geladene Bewerbungen bleiben sichtbar."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText("Bewerbungen konnten nicht geladen werden")).not.toBeInTheDocument();
  });

  it("does not show data from the previous owner during a repository switch", async () => {
    let resolveNext!: (page: { items: SessionApplicationV1[]; nextCursor: null }) => void;
    const previous = repositoryWithList(
      vi.fn().mockResolvedValue({ items: [application("previous-owner")], nextCursor: null })
    );
    const next = repositoryWithList(
      vi.fn(
        () =>
          new Promise<{ items: SessionApplicationV1[]; nextCursor: null }>((resolve) => {
            resolveNext = resolve;
          })
      )
    );

    const view = renderSection(previous);
    await screen.findByText("Loading UX Testrolle");

    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={next} />
      </LangProvider>
    );

    expect(screen.getByText("Bewerbungen werden geladen…")).toBeInTheDocument();
    expect(screen.queryByText("Loading UX Testrolle")).not.toBeInTheDocument();

    resolveNext({ items: [], nextCursor: null });
    await screen.findByText("Noch keine Bewerbungen");
  });
});
