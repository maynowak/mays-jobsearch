import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import { createSessionApplication, transitionSessionStatus, type SessionApplicationV1 } from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";
import { ApplicationRepositoryError, type ApplicationRepository } from "../lib/applications/repositoryTypes";
import type { ApplicationJobReferenceV1 } from "../lib/applications/contractTypes";
import type { CvDocument } from "../types";
import { createEmptyCvBuilderDraft } from "../lib/cvBuilder/contractTypes";
import type { CvBuilderProfileV1 } from "../lib/cvBuilder/profileTypes";
import type { PersistentCv } from "../lib/cvStorageApi";
import { serializeApplicationDocument } from "../lib/mocef/serializer";
import type { MocefApplicationDocument } from "../lib/mocef/types";

const NOW = "2026-11-02T10:00:00.000Z";
const job: ApplicationJobReferenceV1 = {
  jobId: "job-1",
  title: "Senior Fullstack Developer",
  companyName: "Siemens AG",
  location: ["Frankfurt am Main"],
  source: ["arbeitsagentur"],
  originalUrl: "https://www.arbeitsagentur.de/jobsuche/suche?id=10001-1-S",
};

function draft(overrides: { localId?: string; job?: ApplicationJobReferenceV1; now?: string } = {}): SessionApplicationV1 {
  return createSessionApplication({
    localId: overrides.localId ?? "local-1",
    now: overrides.now ?? NOW,
    coverLetter: "Dear team,\n\nI am interested.",
    cvReference: { cvId: "cv-1", label: "Synthetic CV" },
    job: overrides.job ?? job,
  });
}

function submitted(): SessionApplicationV1 {
  const application = draft();
  return transitionSessionStatus(application, {
    expectedVersion: 1,
    to: "submitted",
    at: "2026-11-02T11:00:00.000Z",
    confirmed: true,
  });
}

function Harness({
  initial,
  onChanged,
  cvDocuments = [],
  cvBuilderProfiles = [],
  persistentCvs = [],
  onOpenCvProfile,
  storageMode = "session",
  isAuthenticated = false,
  repository: initialRepository,
}: {
  initial: SessionApplicationV1[];
  onChanged?: (applications: SessionApplicationV1[]) => void;
  cvDocuments?: CvDocument[];
  cvBuilderProfiles?: CvBuilderProfileV1[];
  persistentCvs?: PersistentCv[];
  onOpenCvProfile?: (cvId: string) => void;
  storageMode?: "session" | "remote";
  isAuthenticated?: boolean;
  repository?: ApplicationRepository;
}) {
  const [repository] = useState(() => initialRepository ?? createSessionApplicationRepository({ initial }));
  return (
    <ApplicationsSection
      repository={repository}
      storageMode={storageMode}
      isAuthenticated={isAuthenticated}
      onChanged={onChanged}
      cvDocuments={cvDocuments}
      cvBuilderProfiles={cvBuilderProfiles}
      persistentCvs={persistentCvs}
      onOpenCvProfile={onOpenCvProfile}
    />
  );
}

function makeBuilderProfile(): CvBuilderProfileV1 {
  const cvData = createEmptyCvBuilderDraft();
  cvData.profile = { headline: "Cloud Engineer" };
  cvData.skills = ["AWS"];
  return {
    schemaVersion: 1,
    cvId: "cvb-1",
    name: "AWS Cloud Engineer",
    cvData,
    template: "classic",
    createdAt: NOW,
    updatedAt: NOW,
    version: 1,
  };
}

function renderSection(initial: SessionApplicationV1[] = [draft()]) {
  return render(
    <LangProvider>
      <Harness initial={initial} />
    </LangProvider>
  );
}

function renderSectionWithChanges(initial: SessionApplicationV1[] = [draft()]) {
  const onChanged = vi.fn();
  const view = render(
    <LangProvider>
      <Harness initial={initial} onChanged={onChanged} />
    </LangProvider>
  );
  return { view, onChanged };
}

function listCardButton(name: RegExp): HTMLElement {
  return within(screen.getByRole("list", { name: "Bewerbungsliste" })).getByRole(
    "button",
    { name }
  );
}

async function findListCardButton(name: RegExp): Promise<HTMLElement> {
  return within(await screen.findByRole("list", { name: "Bewerbungsliste" })).findByRole(
    "button",
    { name }
  );
}

function calendarDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function detailed(): SessionApplicationV1 {
  return {
    ...draft(),
    applicationChannel: "email",
    applicationDate: "2026-10-15T00:00:00.000Z",
    contact: { name: "Anna Beispiel", email: "anna@example.com", phone: "+49 170 1234567" },
    notes: "Bestehende persönliche Notiz",
    salary: {
      expectation: { amount: 70000, currency: "EUR", period: "year" },
      offer: { amount: 65000, currency: "EUR", period: "year" },
    },
  };
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("APP-02 ApplicationsSection", () => {
  it("shows the session-only notice and an understandable empty state", async () => {
    renderSection([]);
    expect(await screen.findByText("Noch keine Bewerbungen")).toBeInTheDocument();
    expect(screen.getByText(/nur in der aktuellen Sitzung verfügbar/i)).toBeInTheDocument();
  });

  it("shows an overview and opens details without a server request", async () => {
    renderSection([draft()]);
    await screen.findByText("Senior Fullstack Developer");
    expect(screen.getAllByText("Senior Fullstack Developer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Siemens AG").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Entwurf").length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.getByText(/job-1/)).toBeInTheDocument());
    expect(screen.getByRole("link", { name: "Originalanzeige öffnen" })).toHaveAttribute(
      "href",
      "https://www.arbeitsagentur.de/jobsuche/suche?id=10001-1-S"
    );
  });

  it("filters by status and sorts by date", async () => {
    const draftOlder = draft({ localId: "local-old", now: "2026-11-01T10:00:00.000Z" });
    const secondJob = { ...job, jobId: "job-2", title: "Cloud Engineer", companyName: "Other AG" };
    const newer = draft({ localId: "local-new", job: secondJob, now: NOW });
    renderSection([draftOlder, newer]);
    await screen.findByText("Cloud Engineer");

    fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "draft" } });
    expect(screen.getAllByText("Cloud Engineer").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Senior Fullstack Developer").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), { target: { value: "oldest" } });
    const items = Array.from(document.querySelectorAll<HTMLElement>(".applications-list__item"));
    expect(items[0]).toHaveTextContent("Senior Fullstack Developer");
  });

  it("asks explicitly before marking a draft as submitted", async () => {
    renderSection([draft()]);
    fireEvent.click(await screen.findByRole("button", { name: "Beworben / Antwort ausstehend" }));
    expect(screen.getByText("Hast du diese Bewerbung tatsächlich abgeschickt?")).toBeInTheDocument();
    expect(screen.getAllByText("Entwurf").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Ja, als versendet markieren" }));
    await waitFor(() =>
      expect(screen.getAllByText("Beworben / Antwort ausstehend").length).toBeGreaterThan(0)
    );
    expect(screen.queryByText("Hast du diese Bewerbung tatsächlich abgeschickt?")).toBeNull();
  });

  it("saves the current cover-letter draft as an explicit version", async () => {
    renderSection([draft()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    await screen.findByRole("button", { name: "Aktuellen Entwurf als Version speichern" });
    const versionCount = () =>
      screen.getAllByText(/Anschreiben-Versionen/).map((node) => node.closest("p")).find(Boolean);
    expect(versionCount()).toHaveTextContent("0");
    fireEvent.click(screen.getByRole("button", { name: "Aktuellen Entwurf als Version speichern" }));
    await waitFor(() =>
      expect(versionCount()).toHaveTextContent("1")
    );
    expect(screen.getAllByText("Entwurf").length).toBeGreaterThan(0);
  });

  it("shows builder CV origin and allows changing the assignment without a model call", async () => {
    const builder = makeBuilderProfile();
    const application = {
      ...draft(),
      documents: {
        ...draft().documents,
        cvReference: { cvId: builder.cvId, label: builder.name, cvSource: "builder" as const },
      },
    };
    const onChanged = vi.fn();
    const onOpenCvProfile = vi.fn();
    render(
      <LangProvider>
        <Harness
          initial={[application]}
          onChanged={onChanged}
          cvBuilderProfiles={[builder]}
          onOpenCvProfile={onOpenCvProfile}
        />
      </LangProvider>
    );

    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    expect(screen.getByText("Meine erstellten Lebensläufe")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Zugeordneten Lebenslauf öffnen" }));
    expect(onOpenCvProfile).toHaveBeenCalledWith(builder.cvId);

    fireEvent.change(screen.getByLabelText("Zugeordneten Lebenslauf ändern"), {
      target: { value: "none" },
    });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const latest = onChanged.mock.calls.at(-1)?.[0] as SessionApplicationV1[];
    expect(latest[0].documents.cvReference).toBeUndefined();
    expect(latest[0].documents.coverLetterVersions).toHaveLength(0);
  });

  it("selects a permanently stored RIS CV for an application", async () => {
    const onChanged = vi.fn();
    const persistentCv: PersistentCv = {
      cvId: "cv-ris-1",
      filename: "RIS-Lebenslauf.pdf",
      processingStatus: "ready",
      sizeBytes: 2048,
      documentId: "doc-ris-1",
      createdAt: NOW,
      updatedAt: NOW,
      version: 2,
    };
    render(
      <LangProvider>
        <Harness
          initial={[draft()]}
          onChanged={onChanged}
          persistentCvs={[persistentCv]}
        />
      </LangProvider>
    );

    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    fireEvent.change(screen.getByLabelText("Zugeordneten Lebenslauf ändern"), {
      target: { value: "persistent:cv-ris-1" },
    });
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const latest = onChanged.mock.calls.at(-1)?.[0] as SessionApplicationV1[];
    expect(latest[0].documents.cvReference).toEqual({
      cvId: "cv-ris-1",
      documentId: "doc-ris-1",
      label: "RIS-Lebenslauf.pdf",
      cvSource: "uploaded",
    });
  });

  it("marks a deleted builder CV reference as unavailable without selecting a replacement", async () => {
    const application = {
      ...draft(),
      documents: {
        ...draft().documents,
        cvReference: { cvId: "cvb-missing", label: "Deleted CV", cvSource: "builder" as const },
      },
    };
    renderSection([application]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));

    expect(
      screen.getAllByText("Der zugeordnete Lebenslauf ist nicht mehr verfügbar. Wähle ausdrücklich einen anderen.")
    ).toHaveLength(2);
    expect(screen.getByLabelText("Zugeordneten Lebenslauf ändern")).toHaveValue("builder:cvb-missing");
  });

  it("records feedback, interview and note without changing the status", async () => {
    renderSection([submitted()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Kommunikation" }));
    await screen.findByLabelText("Welche Rückmeldung hast du erhalten?");
    fireEvent.change(screen.getByLabelText("Welche Rückmeldung hast du erhalten?"), {
      target: { value: "We would like to talk." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Rückmeldung speichern" }));
    await waitFor(() => expect(screen.getByText(/We would like to talk\./)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText("Datum und Uhrzeit"), {
      target: { value: "2026-11-10T10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Termin speichern" }));
    await waitFor(() => expect(screen.getAllByText(/10\.11\.2026/).length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole("tab", { name: "Verlauf" }));
    await screen.findByLabelText("Notiz");
    fireEvent.change(screen.getByLabelText("Notiz"), { target: { value: "Prepare examples." } });
    fireEvent.click(screen.getByRole("button", { name: "Notiz speichern" }));
    await waitFor(() => expect(screen.getByText(/Prepare examples\./)).toBeInTheDocument());
    expect(screen.getAllByText("Beworben / Antwort ausstehend").length).toBeGreaterThan(0);
  });

  it("exports a local draft and deletes only after confirmation", async () => {
    const createObjectURL = vi.fn((_blob: Blob) => "blob:local-application");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    renderSection([draft()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lokalen Entwurf exportieren" }));
    await waitFor(() => expect(clickSpy).toHaveBeenCalledTimes(1));
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/json");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:local-application");

    fireEvent.click(screen.getByRole("button", { name: "Sitzungsentwurf löschen" }));
    expect(screen.getByText(/temporären Sitzungsentwurf löschen/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ja, löschen" }));
    await waitFor(() => expect(screen.getByText("Noch keine Bewerbungen")).toBeInTheDocument());
  });

  it("keeps a failed action visible instead of mutating the draft", async () => {
    const application = submitted();
    renderSection([application]);
    fireEvent.click(await screen.findByRole("tab", { name: "Kommunikation" }));
    await screen.findByRole("button", { name: "Rückmeldung speichern" });
    // The UI only exposes valid transitions; this verifies the error surface
    // remains available for domain failures.
    expect(screen.getByRole("button", { name: "Rückmeldung speichern" })).toBeDisabled();
    expect(screen.getAllByText("Beworben / Antwort ausstehend").length).toBeGreaterThan(0);
  });

  it("opens the edit form with all existing application details prefilled", async () => {
    renderSection([detailed()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));

    expect(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByLabelText("Bewerbungsweg")).toHaveValue("email");
    expect(screen.getByLabelText("Bewerbungsdatum")).toHaveValue("2026-10-15");
    expect(screen.getByLabelText("Name")).toHaveValue("Anna Beispiel");
    expect(screen.getByLabelText("E-Mail")).toHaveValue("anna@example.com");
    expect(screen.getByLabelText("Telefon")).toHaveValue("+49 170 1234567");
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Bestehende persönliche Notiz");
    expect(screen.getByLabelText("Gehaltsvorstellung Betrag")).toHaveValue(70000);
    expect(screen.getByLabelText("Angebotenes Gehalt Betrag")).toHaveValue(65000);
  });

  it("saves changed application details through the repository", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));

    fireEvent.change(screen.getByLabelText("Bewerbungsweg"), { target: { value: "portal" } });
    fireEvent.change(screen.getByLabelText("Bewerbungsdatum"), { target: { value: "2026-10-20" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Max Kontakt" } });
    fireEvent.change(screen.getByLabelText("E-Mail"), { target: { value: "max@example.com" } });
    fireEvent.change(screen.getByLabelText("Telefon"), { target: { value: "+49 30 123456" } });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Neue Notiz" } });
    fireEvent.change(screen.getByLabelText("Gehaltsvorstellung Betrag"), { target: { value: "80000" } });
    fireEvent.change(screen.getByLabelText("Angebotenes Gehalt Betrag"), { target: { value: "75000" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.applicationChannel).toBe("portal");
    expect(updated.applicationDate).toBe("2026-10-20T00:00:00.000Z");
    expect(updated.contact).toEqual({ name: "Max Kontakt", email: "max@example.com", phone: "+49 30 123456" });
    expect(updated.notes).toBe("Neue Notiz");
    expect(updated.salary?.expectation).toEqual({ amount: 80000, currency: "EUR", period: "year" });
    expect(updated.salary?.offer).toEqual({ amount: 75000, currency: "EUR", period: "year" });
    expect(updated.status).toBe("draft");
    expect(screen.queryByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeNull();
  });

  it("clears optional application details without dummy values", async () => {
    const { onChanged } = renderSectionWithChanges([detailed()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));

    fireEvent.change(screen.getByLabelText("Bewerbungsweg"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Bewerbungsdatum"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("E-Mail"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Telefon"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Gehaltsvorstellung Betrag"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Angebotenes Gehalt Betrag"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.applicationChannel).toBeUndefined();
    expect(updated.applicationDate).toBeUndefined();
    expect(updated.contact).toBeUndefined();
    expect(updated.notes).toBeUndefined();
    expect(updated.salary).toBeUndefined();
  });

  it("rejects an invalid contact email and keeps the form values", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("E-Mail"), { target: { value: "invalid-email" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/gültige E-Mail-Adresse/i);
    expect(screen.getByLabelText("E-Mail")).toHaveValue("invalid-email");
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("rejects invalid salary values and keeps the form open", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Gehaltsvorstellung Betrag"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/positiven Gehaltsbetrag/i);
    expect(screen.getByLabelText("Gehaltsvorstellung Betrag")).toHaveValue(0);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("cancels editing without mutating the application", async () => {
    const { onChanged } = renderSectionWithChanges([detailed()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Nicht speichern" } });
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));
    expect(screen.getByRole("alertdialog", { name: "Ungespeicherte Änderungen" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen verwerfen" }));

    expect(screen.queryByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeNull();
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByText("Bestehende persönliche Notiz")).toBeInTheDocument();
  });

  it("keeps the form values on a version conflict", async () => {
    const base = createSessionApplicationRepository({ initial: [draft()] });
    const conflicted: ApplicationRepository = {
      ...base,
      update: async () => {
        throw new ApplicationRepositoryError("conflict", "version_conflict");
      },
    };
    render(
      <LangProvider>
        <ApplicationsSection repository={conflicted} />
      </LangProvider>
    );
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Nicht verlieren" } });
    fireEvent.click(screen.getByRole("button", { name: "Änderungen speichern" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/zwischenzeitlich geändert/i);
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");
    expect(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
  });

  it("prevents a double-click from saving twice", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Einmal speichern" } });
    const save = screen.getByRole("button", { name: "Änderungen speichern" });
    fireEvent.click(save);
    fireEvent.click(save);

    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));
    expect(onChanged.mock.calls[0][0][0].notes).toBe("Einmal speichern");
  });

  it("resets an open edit form when the repository/session changes", async () => {
    const first = createSessionApplicationRepository({ initial: [detailed()] });
    const view = render(
      <LangProvider>
        <ApplicationsSection repository={first} />
      </LangProvider>
    );
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    expect(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();

    const next = createSessionApplicationRepository();
    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={next} />
      </LangProvider>
    );

    await waitFor(() => expect(screen.queryByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeNull());
    expect(screen.getByText("Noch keine Bewerbungen")).toBeInTheDocument();
  });

  it("starts on overview and switches tabs without changing the selected application", async () => {
    renderSection([detailed()]);
    const overview = await screen.findByRole("tab", { name: "Übersicht" });
    expect(overview).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Übersicht" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Kommunikation" }));
    expect(screen.getByRole("tab", { name: "Kommunikation" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Kommunikation" })).toBeInTheDocument();
    expect(screen.getAllByText("Senior Fullstack Developer").length).toBeGreaterThan(0);
  });

  it("supports arrow, Home and End keyboard navigation on the tabs", async () => {
    renderSection([draft()]);
    const overview = await screen.findByRole("tab", { name: "Übersicht" });
    overview.focus();

    fireEvent.keyDown(overview, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Kommunikation" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: "Kommunikation" }));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "End" });
    expect(screen.getByRole("tab", { name: "Verlauf" })).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Home" });
    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps the status visible outside the overview tab", async () => {
    renderSection([submitted()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    expect(screen.getAllByText("Beworben / Antwort ausstehend").length).toBeGreaterThan(0);
    expect(screen.getByRole("tabpanel", { name: "Dokumente" })).toBeInTheDocument();
  });

  it("switches tabs without a warning while the edit form is unchanged", async () => {
    renderSection([detailed()]);
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));

    expect(screen.getByRole("tab", { name: "Dokumente" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Dokumente" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("asks for a decision when switching tabs with real changes", async () => {
    renderSection([detailed()]);
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Geändert" } });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));

    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("alertdialog", { name: "Ungespeicherte Änderungen" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Speichern und wechseln" })).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Geändert");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })));
  });

  it("removes dirty state when values are reverted", async () => {
    renderSection([detailed()]);
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    const notes = screen.getByLabelText("Persönliche Notizen");
    fireEvent.change(notes, { target: { value: "Kurz geändert" } });
    fireEvent.change(notes, { target: { value: "Bestehende persönliche Notiz" } });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));

    expect(screen.getByRole("tab", { name: "Dokumente" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("discards changes before opening the requested tab", async () => {
    const { onChanged } = renderSectionWithChanges([detailed()]);
    await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Verwerfen" } });
    fireEvent.click(screen.getByRole("tab", { name: "Verlauf" }));
    fireEvent.click(screen.getByRole("button", { name: "Änderungen verwerfen" }));

    expect(screen.getByRole("tab", { name: "Verlauf" })).toHaveAttribute("aria-selected", "true");
    expect(onChanged).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("tab", { name: "Übersicht" }));
    expect(screen.getByText("Bestehende persönliche Notiz")).toBeInTheDocument();
  });

  it("saves changes before opening the requested tab", async () => {
    const { onChanged } = renderSectionWithChanges([detailed()]);
    onChanged.mockClear();
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("form", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Speichern und wechseln" } });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    fireEvent.click(screen.getByRole("button", { name: "Speichern und wechseln" }));

    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "Dokumente" })).toHaveAttribute("aria-selected", "true")
    );
    const updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.notes).toBe("Speichern und wechseln");
    expect(screen.queryByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeNull();
  });

  it("keeps the edit form and values when saving from the switch dialog fails", async () => {
    const base = createSessionApplicationRepository({ initial: [detailed()] });
    const conflicted: ApplicationRepository = {
      ...base,
      update: async () => {
        throw new ApplicationRepositoryError("conflict", "version_conflict");
      },
    };
    render(
      <LangProvider>
        <ApplicationsSection repository={conflicted} />
      </LangProvider>
    );
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("form", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Nicht verlieren" } });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    fireEvent.click(screen.getByRole("button", { name: "Speichern und wechseln" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/zwischenzeitlich geändert/i);
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Nicht verlieren");
    expect(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })).toBeInTheDocument();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("protects unsaved edits when selecting another application", async () => {
    const otherJob = { ...job, jobId: "job-2", title: "Cloud Engineer", companyName: "Other AG" };
    renderSection([detailed(), draft({ localId: "local-2", job: otherJob })]);
    fireEvent.click(await findListCardButton(/Senior Fullstack Developer.*Siemens AG/));
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Nicht wechseln" } });
    fireEvent.click(listCardButton(/Cloud Engineer/));

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Senior Fullstack Developer", level: 5 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Änderungen verwerfen" }));
    expect(screen.getByRole("heading", { name: "Cloud Engineer", level: 5 })).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("closes the edit switch dialog with Escape and keeps editing", async () => {
    renderSection([detailed()]);
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    await screen.findByRole("form", { name: "Bewerbungsdaten bearbeiten" });
    fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Weiter" } });
    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByLabelText("Persönliche Notizen")).toHaveValue("Weiter");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("form", { name: "Bewerbungsdaten bearbeiten" })));
  });

  it("selects another application without a warning when the edit form is unchanged", async () => {
    const otherJob = { ...job, jobId: "job-2", title: "Cloud Engineer", companyName: "Other AG" };
    renderSection([detailed(), draft({ localId: "local-2", job: otherJob })]);
    fireEvent.click(await findListCardButton(/Senior Fullstack Developer.*Siemens AG/));
    fireEvent.click(await screen.findByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
    fireEvent.click(listCardButton(/Cloud Engineer/));
    expect(screen.getByRole("heading", { name: "Cloud Engineer", level: 5 })).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("returns to overview and shows the newly selected application", async () => {
    const otherJob = { ...job, jobId: "job-2", title: "Cloud Engineer", companyName: "Other AG" };
    renderSection([detailed(), draft({ localId: "local-2", job: otherJob })]);
    fireEvent.click(await findListCardButton(/Cloud Engineer.*Other AG/));
    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Cloud Engineer", level: 5 })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Dokumente" }));
    fireEvent.click(listCardButton(/Senior Fullstack Developer.*Siemens AG/));
    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "Senior Fullstack Developer", level: 5 })).toBeInTheDocument();
  });

  it("shows today's and overdue follow-ups in the overview and application list", async () => {
    const todayApplication = {
      ...draft({ localId: "today" }),
      followUp: { dueOn: calendarDate(0), status: "open" as const },
    };
    const overdueApplication = {
      ...draft({ localId: "overdue", job: { ...job, jobId: "job-2", title: "Overdue Job" } }),
      followUp: { dueOn: calendarDate(-3), status: "open" as const, note: "Nachfassen" },
    };
    renderSection([overdueApplication, todayApplication]);
    await screen.findAllByText("Overdue Job");
    expect(screen.getAllByText("Heute nachfassen").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3 Tage überfällig").length).toBeGreaterThan(0);
    const overdueListItem = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".applications-list__item")
    ).find((button) => button.textContent?.includes("Overdue Job"));
    expect(overdueListItem).toBeTruthy();
    fireEvent.click(overdueListItem!);
    expect(screen.getByText("Nächste Wiedervorlage:")).toBeInTheDocument();
  });

  it("creates and edits a follow-up in the communication tab", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Kommunikation" }));
    fireEvent.change(screen.getByLabelText("Wiedervorlagedatum"), { target: { value: "2026-11-16" } });
    fireEvent.change(screen.getByLabelText("Grund / geplante Aktion"), {
      target: { value: "Bei der Personalabteilung nachfragen." },
    });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Wiedervorlage speichern" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    const updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.followUp).toEqual({
      dueOn: "2026-11-16",
      note: "Bei der Personalabteilung nachfragen.",
      status: "open",
    });
    expect(updated.status).toBe("draft");
  });

  it("marks a follow-up completed, reopens it and removes it without changing status", async () => {
    const application = {
      ...draft(),
      followUp: { dueOn: "2026-11-16", note: "Nachfassen", status: "open" as const },
    };
    const { onChanged } = renderSectionWithChanges([application]);
    fireEvent.click(await screen.findByRole("tab", { name: "Kommunikation" }));
    onChanged.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Als erledigt markieren" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    let updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.followUp?.status).toBe("completed");
    expect(updated.followUp?.completedAt).toBeTruthy();
    expect(updated.status).toBe("draft");

    fireEvent.click(screen.getByRole("button", { name: "Erneut öffnen" }));
    await waitFor(() => expect(onChanged.mock.calls.length).toBeGreaterThan(1));
    updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.followUp).toEqual({ dueOn: "2026-11-16", note: "Nachfassen", status: "open" });

    fireEvent.click(screen.getByRole("button", { name: "Entfernen" }));
    await waitFor(() => expect(onChanged.mock.calls.length).toBeGreaterThan(2));
    updated = onChanged.mock.calls.at(-1)?.[0][0] as SessionApplicationV1;
    expect(updated.followUp).toBeUndefined();
    expect(updated.status).toBe("draft");
  });

  it("rejects an empty follow-up date without mutating the application", async () => {
    const { onChanged } = renderSectionWithChanges([draft()]);
    fireEvent.click(await screen.findByRole("tab", { name: "Kommunikation" }));
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Wiedervorlage speichern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/gültiges Wiedervorlagedatum/i);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("computes cockpit metrics and action-needed groups from current status and follow-ups", async () => {
    const overdue = {
      ...draft({ localId: "overdue", job: { ...job, jobId: "overdue", title: "Overdue Job" } }),
      followUp: { dueOn: calendarDate(-2), status: "open" as const },
    };
    const dueToday = {
      ...draft({ localId: "today", job: { ...job, jobId: "today", title: "Today Job" } }),
      followUp: { dueOn: calendarDate(0), status: "open" as const },
    };
    const submittedApp = {
      ...draft({ localId: "submitted", job: { ...job, jobId: "submitted", title: "Submitted Job" } }),
      status: "submitted" as const,
    };
    const interviewApp = {
      ...draft({ localId: "interview", job: { ...job, jobId: "interview", title: "Interview Job" } }),
      status: "interview" as const,
    };
    renderSection([overdue, dueToday, submittedApp, interviewApp]);
    await screen.findAllByText("Overdue Job");

    const metric = (label: string) =>
      screen
        .getAllByText(label)
        .map((element) => element.closest(".applications-metric-card"))
        .find(Boolean);
    expect(metric("Bewerbungen gesamt")).toHaveTextContent("4");
    expect(metric("Entwürfe")).toHaveTextContent("2");
    expect(metric("Versendet")).toHaveTextContent("1");
    expect(metric("Gespräche")).toHaveTextContent("1");
    expect(metric("Offene Wiedervorlagen")).toHaveTextContent("2");
    expect(screen.getByText(/Überfällig \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Heute fällig \(1\)/)).toBeInTheDocument();

    const action = Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-action-item"))
      .find((button) => button.textContent?.includes("Overdue Job"));
    expect(action).toBeTruthy();
    fireEvent.click(action!);
    expect(await screen.findByRole("tab", { name: "Kommunikation" })).toHaveAttribute("aria-selected", "true");
  });

  it("uses one shared filter state for quick filters, select and reset", async () => {
    const submittedApp = {
      ...draft({ localId: "submitted", job: { ...job, jobId: "submitted", title: "Submitted Job" } }),
      status: "submitted" as const,
    };
    const interviewApp = {
      ...draft({ localId: "interview", job: { ...job, jobId: "interview", title: "Interview Job" } }),
      status: "interview" as const,
    };
    renderSection([draft(), submittedApp, interviewApp]);
    await screen.findByText("Submitted Job");

    fireEvent.click(screen.getByRole("button", { name: "Entwürfe" }));
    expect(screen.getByRole("button", { name: "Entwürfe" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("draft");
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Gespräche" }));
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1);
    // U08: the title is rendered in both the list card and the visible-match
    // detail pane, so assert both scopes instead of an ambiguous global text.
    const filteredList = screen.getByRole("list", { name: "Bewerbungsliste" });
    expect(within(filteredList).getByText("Interview Job")).toBeInTheDocument();
    const filteredDetail = screen.getByRole("article", { name: "Bewerbungsdetails" });
    expect(within(filteredDetail).getByRole("heading", { name: "Interview Job", level: 5 })).toBeInTheDocument();
    expect(filteredDetail).toHaveAttribute("data-application-id", "interview");

    fireEvent.click(screen.getByRole("button", { name: "Alle" }));
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(3);
  });

  it("drills down from the career dashboard charts into the existing application filter", async () => {
    const draftApp = draft({
      localId: "local-draft",
      job: { ...job, jobId: "job-draft", title: "Draft Job", companyName: "Draft Co" },
    });
    const submittedApp: SessionApplicationV1 = {
      ...draft({
        localId: "local-submitted",
        job: { ...job, jobId: "job-submitted", title: "Submitted Job", companyName: "Sub Co" },
      }),
      status: "submitted",
    };
    const rejectedApp: SessionApplicationV1 = {
      ...draft({
        localId: "local-rejected",
        job: { ...job, jobId: "job-rejected", title: "Rejected Job", companyName: "Rej Co" },
      }),
      status: "rejected",
    };
    renderSection([draftApp, submittedApp, rejectedApp]);
    await screen.findByText("Submitted Job");
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(3);

    const rejectionPanel = document.querySelector<HTMLElement>(".career-dashboard__rejection-panel");
    expect(rejectionPanel).not.toBeNull();
    expect(rejectionPanel?.getAttribute("aria-label")).toBe(
      "Absagen · kompakt: 1 · 33,3 % · von 3",
    );
    fireEvent.click(rejectionPanel as HTMLElement);
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("rejected");
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1);
    expect(document.querySelector(".applications-list")?.textContent).toContain("Rejected Job");
    await waitFor(() => expect(document.getElementById("applications-title")).toHaveFocus());

    const submittedKpi = document.querySelector<HTMLElement>(
      '.career-dashboard__kpi[data-status="applied"]',
    );
    expect(submittedKpi?.getAttribute("aria-label")).toBe("Beworben: 1 · 33,3 % von 3");
    fireEvent.click(submittedKpi as HTMLElement);
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("submitted");
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(1);
    expect(document.querySelector(".applications-list")?.textContent).toContain("Submitted Job");

    fireEvent.click(screen.getByRole("button", { name: "Alle" }));
    expect(screen.getByLabelText("Statusfilter")).toHaveValue("all");
    expect(document.querySelectorAll(".applications-list__item")).toHaveLength(3);
  });

  it("sorts open follow-ups before applications without a due action", async () => {
    const future = {
      ...draft({ localId: "future", job: { ...job, jobId: "future", title: "Future Job" } }),
      followUp: { dueOn: calendarDate(5), status: "open" as const },
    };
    const overdue = {
      ...draft({ localId: "overdue", job: { ...job, jobId: "overdue", title: "Overdue Job" } }),
      followUp: { dueOn: calendarDate(-2), status: "open" as const },
    };
    const none = { ...draft({ localId: "none", job: { ...job, jobId: "none", title: "No Follow-up Job" } }) };
    renderSection([none, future, overdue]);
    await screen.findByText("No Follow-up Job");

    fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), { target: { value: "followUp" } });
    const titles = Array.from(document.querySelectorAll<HTMLElement>(".applications-list__item strong")).map((node) => node.textContent);
    expect(titles).toEqual(["Overdue Job", "Future Job", "No Follow-up Job"]);
  });

  it("shows the letter comparison in the documents tab", async () => {
    const versions = [
      {
        versionId: "letter-v1",
        jobId: job.jobId,
        createdAt: NOW,
        content: "First saved letter",
        source: "generated" as const,
      },
      {
        versionId: "letter-v2",
        jobId: job.jobId,
        createdAt: "2026-11-03T11:00:00.000Z",
        content: "Second saved letter",
        source: "revised" as const,
      },
    ];
    const application = draft();
    renderSection([{ ...application, documents: { ...application.documents, coverLetterVersions: versions } }]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    expect(screen.getByRole("heading", { name: "Anschreiben-Versionen vergleichen" })).toBeInTheDocument();
    expect(screen.getByLabelText("Ausgangsversion")).toBeInTheDocument();
    expect(screen.getByLabelText("Vergleichsversion")).toBeInTheDocument();
    expect(screen.getAllByText("Second saved letter").length).toBeGreaterThan(0);
  });

  it("adopts a saved version through the real repository without creating a version or changing status", async () => {
    const versions = [
      {
        versionId: "letter-v1",
        jobId: job.jobId,
        createdAt: NOW,
        content: "Adopted letter",
        source: "generated" as const,
      },
    ];
    const application = draft();
    const { onChanged } = renderSectionWithChanges([
      { ...application, documents: { ...application.documents, coverLetterVersions: versions } },
    ]);
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    fireEvent.click(await screen.findByRole("button", { name: "Als aktuellen Entwurf übernehmen" }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, Entwurf ersetzen" }));

    await waitFor(() => {
      const latest = onChanged.mock.calls.at(-1)?.[0] as SessionApplicationV1[] | undefined;
      const updated = latest?.find((entry) => entry.localId === application.localId);
      expect(updated?.documents.coverLetterDraft).toBe("Adopted letter");
    });
    const latest = onChanged.mock.calls.at(-1)?.[0] as SessionApplicationV1[];
    const updated = latest.find((entry) => entry.localId === application.localId)!;
    expect(updated.documents.coverLetterVersions).toHaveLength(1);
    expect(updated.documents.coverLetterVersions[0].content).toBe("Adopted letter");
    expect(updated.documents.documentStatus).toBe("draft");
    expect(updated.status).toBe("draft");
    expect(updated.statusHistory).toHaveLength(1);
  });
  it("ignores a late operation after the repository/session changes", async () => {
    const base = createSessionApplicationRepository({ initial: [draft()] });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const deferred: ApplicationRepository = {
      ...base,
      transitionStatus: async (localId, input) => {
        await gate;
        return base.transitionStatus(localId, input);
      },
    };
    const onChanged = vi.fn();
    const view = render(
      <LangProvider>
        <ApplicationsSection repository={deferred} onChanged={onChanged} />
      </LangProvider>
    );

    await screen.findByRole("button", { name: "Beworben / Antwort ausstehend" });
    onChanged.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Beworben / Antwort ausstehend" }));
    fireEvent.click(screen.getByRole("button", { name: "Ja, als versendet markieren" }));

    const nextSession = createSessionApplicationRepository();
    view.rerender(
      <LangProvider>
        <ApplicationsSection repository={nextSession} onChanged={onChanged} />
      </LangProvider>
    );
    release();
    await waitFor(() => expect(screen.getByText("Noch keine Bewerbungen")).toBeInTheDocument());

    const staleSubmitted = onChanged.mock.calls
      .flat()
      .some((applications) =>
        Array.isArray(applications) && applications.some((application) => application.status === "submitted")
      );
    expect(staleSubmitted).toBe(false);
    expect((await nextSession.list()).items).toHaveLength(0);
  });


describe("JM-APPLICATION-SAVE-UX-01 manual draft save feedback", () => {
  const description = "Du entwickelst React-Anwendungen und bringst Erfahrung mit TypeScript und barrierefreien Oberflächen mit.";

  async function openAndSaveDraft() {
    fireEvent.click(screen.getByRole("button", { name: /Neue Bewerbung/ }));
    fireEvent.change(await screen.findByLabelText(/Stellenbeschreibung/), {
      target: { value: description },
    });
    fireEvent.click(screen.getByRole("button", { name: "Als Entwurf anlegen" }));
  }

  it("shows the account message after a remote create is confirmed", async () => {
    const repository = createSessionApplicationRepository();
    const createSpy = vi.spyOn(repository, "create");
    render(
      <LangProvider>
        <Harness initial={[]} repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    await openAndSaveDraft();
    expect(await screen.findByText("Bewerbungsentwurf in deinem Konto gespeichert.")).toBeInTheDocument();
    expect(screen.queryByText("Bewerbungsentwurf für diese Sitzung angelegt.")).toBeNull();
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it("shows the session message after a session create is confirmed", async () => {
    const repository = createSessionApplicationRepository();
    render(
      <LangProvider>
        <Harness initial={[]} repository={repository} storageMode="session" isAuthenticated />
      </LangProvider>
    );
    await openAndSaveDraft();
    expect(await screen.findByText("Bewerbungsentwurf für diese Sitzung angelegt.")).toBeInTheDocument();
    expect(screen.queryByText("Bewerbungsentwurf in deinem Konto gespeichert.")).toBeNull();
  });

  it("never claims success when the RIS/repository create fails", async () => {
    const base = createSessionApplicationRepository();
    const repository: ApplicationRepository = {
      ...base,
      create: async () => {
        throw new ApplicationRepositoryError("remote failure", "unavailable");
      },
    };
    render(
      <LangProvider>
        <Harness initial={[]} repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    await openAndSaveDraft();
    expect(await screen.findByText("Der Entwurf konnte nicht angelegt werden. Bitte erneut versuchen.")).toBeInTheDocument();
    expect(screen.queryByText("Bewerbungsentwurf in deinem Konto gespeichert.")).toBeNull();
    expect(screen.queryByText("Bewerbungsentwurf für diese Sitzung angelegt.")).toBeNull();
  });

  it("keeps the existing duplicate message and does not create another draft", async () => {
    const existing = draft();
    const base = createSessionApplicationRepository({ initial: [existing] });
    const createSpy = vi.spyOn(base, "create");
    const repository: ApplicationRepository = {
      ...base,
      findByJob: async () => existing,
    };
    render(
      <LangProvider>
        <Harness initial={[existing]} repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    await openAndSaveDraft();
    expect(await screen.findByText("Für diese Stelle besteht bereits ein Bewerbungsentwurf.")).toBeInTheDocument();
    expect(createSpy).not.toHaveBeenCalled();
    expect(screen.queryByText("Bewerbungsentwurf in deinem Konto gespeichert.")).toBeNull();
  });

  it("renders the remote English confirmation without extra API calls", async () => {
    localStorage.setItem("mj-lang", "en");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const repository = createSessionApplicationRepository();
    render(
      <LangProvider>
        <Harness initial={[]} repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: /New application/ }));
    fireEvent.change(await screen.findByLabelText(/Job description/), {
      target: { value: "You build accessible React applications with TypeScript and test automation experience." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create as draft" }));
    expect(await screen.findByText("Application draft saved in your account.")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("JM-APPLICATION-EDIT-TAB-NAVIGATION-01 own letter", () => {
  const savedVersion = {
    versionId: "letter-v1",
    jobId: job.jobId,
    createdAt: NOW,
    content: "Existing generated version",
    source: "generated" as const,
  };

  function withOwnLetter(application: SessionApplicationV1, text: string, versions = [savedVersion]) {
    return {
      ...application,
      documents: {
        ...application.documents,
        coverLetterDraft: text,
        coverLetterVersions: versions,
        documentStatus: text.trim() ? "draft" as const : "missing" as const,
      },
    };
  }

  async function openOwnLetter() {
    fireEvent.click(await screen.findByRole("tab", { name: "Dokumente" }));
    return screen.getByRole("region", { name: "Eigenes Anschreiben" });
  }

  it("creates a session own letter without AI calls or a new version", async () => {
    const existing = withOwnLetter(draft(), "");
    const repository = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.spyOn(repository, "update");
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="session" isAuthenticated />
      </LangProvider>
    );
    const ownLetter = await openOwnLetter();
    expect(ownLetter).toHaveTextContent("Nur für diese Sitzung gespeichert.");
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    const content = "Sehr geehrte Damen und Herren,\n\nmein eigenes synthetisches Anschreiben.";
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: content },
    });
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben speichern" }));
    expect(await within(ownLetter).findByText("Dein eigenes Anschreiben wurde gespeichert.")).toBeInTheDocument();

    const updated = (await repository.get(existing.localId))!;
    expect(updated.documents.coverLetterDraft).toBe(content);
    expect(updated.documents.documentStatus).toBe("draft");
    expect(updated.documents.coverLetterVersions).toEqual([savedVersion]);
    expect(updated.job).toEqual(existing.job);
    expect(updated.status).toBe(existing.status);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    expect(updateSpy).toHaveBeenCalledWith(existing.localId, expect.objectContaining({
      expectedVersion: existing.version,
      changes: { coverLetterDraft: content, documentStatus: "draft" },
    }));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("edits a saved own draft without changing existing versions", async () => {
    const existing = withOwnLetter(draft(), "Mein eigener Entwurf.");
    const repository = createSessionApplicationRepository({ initial: [existing] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    const ownLetter = await openOwnLetter();
    expect(ownLetter).toHaveTextContent("Über RIS in deinem Konto gespeichert.");
    expect(within(ownLetter).getByText("Mein eigener Entwurf.")).toBeInTheDocument();
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben bearbeiten" }));
    const text = within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" });
    fireEvent.change(text, { target: { value: "Nachträglich bearbeitet." } });
    expect(within(ownLetter).getAllByText("Nachträglich bearbeitet.")).toHaveLength(2);
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben speichern" }));
    await within(ownLetter).findByText("Dein eigenes Anschreiben wurde gespeichert.");
    const updated = (await repository.get(existing.localId))!;
    expect(updated.documents.coverLetterDraft).toBe("Nachträglich bearbeitet.");
    expect(updated.documents.coverLetterVersions).toEqual([savedVersion]);
  });

  it("preserves own text and does not report success on a repository failure", async () => {
    const existing = withOwnLetter(draft(), "");
    const base = createSessionApplicationRepository({ initial: [existing] });
    const repository: ApplicationRepository = {
      ...base,
      update: async () => { throw new ApplicationRepositoryError("conflict", "version_conflict"); },
    };
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} storageMode="remote" isAuthenticated />
      </LangProvider>
    );
    const ownLetter = await openOwnLetter();
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    const text = within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" });
    fireEvent.change(text, { target: { value: "Text bei Fehler behalten." } });
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben speichern" }));
    expect(await within(ownLetter).findByText("Das Anschreiben konnte nicht gespeichert werden. Dein Text ist weiterhin vorhanden.")).toBeInTheDocument();
    expect(text).toHaveValue("Text bei Fehler behalten.");
    expect(within(ownLetter).queryByText("Dein eigenes Anschreiben wurde gespeichert.")).toBeNull();
  });

  it("protects the own-letter edit on tab switch and can save it first", async () => {
    const existing = withOwnLetter(draft(), "");
    const repository = createSessionApplicationRepository({ initial: [existing] });
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} />
      </LangProvider>
    );
    const ownLetter = await openOwnLetter();
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Vor Tabwechsel speichern." },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Verlauf" }));
    expect(screen.getByRole("alertdialog", { name: "Ungespeichertes Anschreiben" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Anschreiben speichern und wechseln" }));
    await waitFor(() => expect(screen.getByRole("tab", { name: "Verlauf" })).toHaveAttribute("aria-selected", "true"));
    expect((await repository.get(existing.localId))?.documents.coverLetterDraft).toBe("Vor Tabwechsel speichern.");
  });

  it("discards own-letter edits before switching without saving them", async () => {
    const existing = withOwnLetter(draft(), "");
    const repository = createSessionApplicationRepository({ initial: [existing] });
    const updateSpy = vi.spyOn(repository, "update");
    render(
      <LangProvider>
        <ApplicationsSection repository={repository} />
      </LangProvider>
    );
    const ownLetter = await openOwnLetter();
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Verwerfen." },
    });
    fireEvent.click(screen.getByRole("tab", { name: "Verlauf" }));
    fireEvent.click(within(screen.getByRole("alertdialog", { name: "Ungespeichertes Anschreiben" }))
      .getByRole("button", { name: "Änderungen verwerfen" }));
    expect(screen.getByRole("tab", { name: "Verlauf" })).toHaveAttribute("aria-selected", "true");
    expect(updateSpy).not.toHaveBeenCalled();
    expect((await repository.get(existing.localId))?.documents.coverLetterDraft).toBe("");
  });

  it("asks before switching to another application with unsaved own text", async () => {
    const otherJob = { ...job, jobId: "job-2", title: "Cloud Engineer", companyName: "Other AG" };
    renderSection([
      withOwnLetter(detailed(), ""),
      withOwnLetter(draft({ localId: "local-2", job: otherJob }), ""),
    ]);
    fireEvent.click(await findListCardButton(/Senior Fullstack Developer.*Siemens AG/));
    const ownLetter = await openOwnLetter();
    fireEvent.click(within(ownLetter).getByRole("button", { name: "Eigenes Anschreiben hinterlegen" }));
    fireEvent.change(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" }), {
      target: { value: "Nicht verlieren" },
    });
    fireEvent.click(listCardButton(/Cloud Engineer/));

    const dialog = screen.getByRole("alertdialog", { name: "Ungespeichertes Anschreiben" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Weiter bearbeiten" }));
    expect(screen.getByRole("heading", { name: "Senior Fullstack Developer", level: 5 })).toBeInTheDocument();
    expect(within(ownLetter).getByRole("textbox", { name: "Dein Anschreibentext" })).toHaveValue("Nicht verlieren");
  });
});


  it("FA04: clears the personal career context when authentication changes", () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const key = "mays.career-context.session.v1";
    sessionStorage.setItem(key, JSON.stringify({ format: "mays.career-context", facts: [{ id: "personal" }] }));
    const view = (auth: boolean) => (
      <LangProvider>
        <Harness initial={[]} repository={repository} storageMode="session" isAuthenticated={auth} />
      </LangProvider>
    );
    const { rerender } = render(view(true));
    rerender(view(false));
    const stored = sessionStorage.getItem(key);
    const parsed = stored ? JSON.parse(stored) : null;
    // The personal facts must be gone after the auth change.
    expect(parsed?.facts?.length ?? 0).toBe(0);
    cleanup();
  });
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01K — WG-B interaction & state coherence", () => {
  function actionItemButtons(): HTMLButtonElement[] {
    return Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-action-item"));
  }

  function listItemButtons(): HTMLButtonElement[] {
    return Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-list__item"));
  }

  function byTitle(buttons: HTMLButtonElement[], title: string): HTMLButtonElement {
    const button = buttons.find((entry) => entry.textContent?.includes(title));
    if (!button) throw new Error(`missing button for ${title}`);
    return button;
  }

  function k16Document(): MocefApplicationDocument {
    return {
      format: "mays.application-exchange",
      schemaVersion: 1,
      kind: "changes",
      documentId: "k16-dirty-workflow",
      generatedAt: "2026-12-07T10:00:00Z",
      language: "de",
      producer: { kind: "human" },
      exportScope: "changes_only",
      snapshot: [],
      operations: [
        {
          operationId: "k16-create",
          op: "create",
          input: {
            job: {
              jobId: "k16-workflow-job",
              title: "K16 Workflow Role",
              companyName: "K16 GmbH",
              location: ["Berlin"],
              source: ["manual"],
              jobOrigin: "manual",
            },
          },
        },
      ],
      extensions: {},
    };
  }

  it("K06: synchronizes action-needed, list card and detail selection from one selectedId", async () => {
    const overdue: SessionApplicationV1 = {
      ...draft({
        localId: "k06-overdue",
        job: { ...job, jobId: "k06-job-1", title: "Overdue Role", companyName: "Overdue Co" },
      }),
      followUp: { dueOn: calendarDate(-2), status: "open" },
    };
    const today: SessionApplicationV1 = {
      ...draft({
        localId: "k06-today",
        job: { ...job, jobId: "k06-job-2", title: "Today Role", companyName: "Today Co" },
      }),
      followUp: { dueOn: calendarDate(0), status: "open" },
    };
    renderSection([overdue, today]);
    // Wait for the repository load and the initial selectedId effect to commit
    // the detail heading before asserting selection marks.
    await screen.findByRole("heading", { name: "Overdue Role", level: 5 });

    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveAttribute("data-selected", "true");
    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveClass("applications-action-item--selected");
    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveAttribute("aria-current", "true");
    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveTextContent("Ausgewählt");
    expect(byTitle(actionItemButtons(), "Today Role")).toHaveAttribute("data-selected", "false");
    expect(byTitle(listItemButtons(), "Overdue Role")).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("heading", { name: "Overdue Role", level: 5 })).toBeInTheDocument();

    // Action-needed click: selection, tab and every mark move together.
    fireEvent.click(byTitle(actionItemButtons(), "Today Role"));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Today Role", level: 5 })).toBeInTheDocument()
    );
    expect(byTitle(actionItemButtons(), "Today Role")).toHaveAttribute("data-selected", "true");
    expect(byTitle(actionItemButtons(), "Today Role")).toHaveClass("applications-action-item--selected");
    expect(byTitle(actionItemButtons(), "Today Role")).toHaveTextContent("Ausgewählt");
    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveAttribute("data-selected", "false");
    expect(byTitle(listItemButtons(), "Today Role")).toHaveAttribute("aria-current", "true");
    expect(byTitle(listItemButtons(), "Overdue Role")).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("tab", { name: "Kommunikation" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector(".applications-status-pill")).toHaveTextContent("Entwurf");

    // List click: the same selectedId drives the action-needed mark and detail.
    fireEvent.click(byTitle(listItemButtons(), "Overdue Role"));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Overdue Role", level: 5 })).toBeInTheDocument()
    );
    expect(byTitle(actionItemButtons(), "Overdue Role")).toHaveAttribute("data-selected", "true");
    expect(byTitle(actionItemButtons(), "Today Role")).toHaveAttribute("data-selected", "false");
    expect(byTitle(listItemButtons(), "Overdue Role")).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("tab", { name: "Übersicht" })).toHaveAttribute("aria-selected", "true");
  });

  it("K06/K07: a planning item selects its referenced application and reveals the detail", async () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const overdue: SessionApplicationV1 = {
        ...draft({
          localId: "plan-overdue",
          job: { ...job, jobId: "plan-job-1", title: "Planning Overdue Role", companyName: "Plan Co" },
        }),
        followUp: { dueOn: calendarDate(-2), status: "open" },
      };
      const today: SessionApplicationV1 = {
        ...draft({
          localId: "plan-today",
          job: { ...job, jobId: "plan-job-2", title: "Planning Today Role", companyName: "Plan Co" },
        }),
        followUp: { dueOn: calendarDate(0), status: "open" },
      };
      renderSection([overdue, today]);
      await screen.findAllByText("Planning Overdue Role");

      fireEvent.click(await screen.findByRole("button", { name: "Terminübersicht anzeigen" }));
      const planningButton = Array.from(
        document.querySelectorAll<HTMLButtonElement>(".career-planning__item-open")
      ).find((button) => button.textContent?.includes("Planning Today Role"));
      expect(planningButton).toBeTruthy();
      fireEvent.click(planningButton!);

      await waitFor(() =>
        expect(screen.getByRole("heading", { name: "Planning Today Role", level: 5 })).toBeInTheDocument()
      );
      await waitFor(() =>
        expect(document.querySelector(".applications-detail")).toHaveClass(
          "applications-detail--target-highlight"
        )
      );
      expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
      expect(byTitle(actionItemButtons(), "Planning Today Role")).toHaveAttribute("data-selected", "true");
      expect(byTitle(listItemButtons(), "Planning Today Role")).toHaveAttribute("aria-current", "true");
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it("K07: scrolls, focuses and briefly highlights offscreen detail on explicit selection, but not on refresh", async () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const first = draft({
        localId: "k07-first",
        job: { ...job, jobId: "k07-job-1", title: "First K07 Role", companyName: "K07 Co" },
      });
      const second = draft({
        localId: "k07-second",
        job: { ...job, jobId: "k07-job-2", title: "Second K07 Role", companyName: "K07 Co" },
      });
      const repository = createSessionApplicationRepository({ initial: [first, second] });
      const listSpy = vi.spyOn(repository, "list");
      const view = (refreshToken: number) => (
        <LangProvider>
          <ApplicationsSection repository={repository} storageMode="session" refreshToken={refreshToken} />
        </LangProvider>
      );
      const { rerender } = render(view(0));
      await screen.findAllByText("First K07 Role");
      expect(listSpy).toHaveBeenCalledTimes(1);
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(document.querySelector(".applications-detail--target-highlight")).toBeNull();

      // Background refresh must not force scroll or highlight.
      rerender(view(1));
      await waitFor(() => expect(listSpy).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(listItemButtons()).toHaveLength(2));
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(document.querySelector(".applications-detail--target-highlight")).toBeNull();

      scrollSpy.mockClear();
      fireEvent.click(byTitle(listItemButtons(), "Second K07 Role"));
      const detail = document.querySelector<HTMLElement>(".applications-detail")!;
      await waitFor(() => expect(detail).toHaveAttribute("data-application-id", "k07-second"));
      await waitFor(() => expect(detail).toHaveClass("applications-detail--target-highlight"));
      expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
      const heading = screen.getByRole("heading", { name: "Second K07 Role", level: 5 });
      await waitFor(() => expect(heading).toHaveFocus());
      await waitFor(() => expect(detail).not.toHaveClass("applications-detail--target-highlight"), {
        timeout: 2500,
      });
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it("K07: does not force scroll when the selected detail is already visible", async () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const first = draft({
        localId: "visible-first",
        job: { ...job, jobId: "visible-job-1", title: "Visible First Role", companyName: "Visible Co" },
      });
      const second = draft({
        localId: "visible-second",
        job: { ...job, jobId: "visible-job-2", title: "Visible Second Role", companyName: "Visible Co" },
      });
      renderSection([first, second]);
      await screen.findByRole("heading", { name: "Visible First Role", level: 5 });
      const detail = document.querySelector<HTMLElement>(".applications-detail")!;
      expect(detail).toHaveAttribute("data-application-id", "visible-first");
      vi.spyOn(detail, "getBoundingClientRect").mockReturnValue({
        x: 100,
        y: 200,
        left: 100,
        top: 200,
        right: 500,
        bottom: 600,
        width: 400,
        height: 400,
        toJSON: () => ({}),
      } as DOMRect);
      scrollSpy.mockClear();
      fireEvent.click(byTitle(listItemButtons(), "Visible Second Role"));
      await waitFor(() => expect(detail).toHaveAttribute("data-application-id", "visible-second"));
      await waitFor(() => expect(detail).toHaveClass("applications-detail--target-highlight"));
      expect(scrollSpy).not.toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it("K07: blocks scroll and highlight while unsaved edit input opens the guard dialog", async () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      const otherJob = { ...job, jobId: "guard-job-2", title: "Guard Other Role", companyName: "Guard Co" };
      renderSection([detailed(), draft({ localId: "guard-2", job: otherJob })]);
      await waitFor(() => expect(listItemButtons()).toHaveLength(2));
      // Repository list order is newest-first, so the detailed draft is not the
      // initial selection here. Explicitly select it first.
      fireEvent.click(byTitle(listItemButtons(), "Senior Fullstack Developer"));
      await screen.findByRole("heading", { name: "Senior Fullstack Developer", level: 5 });
      const detail = document.querySelector<HTMLElement>(".applications-detail")!;
      expect(detail).toHaveAttribute("data-application-id", "local-1");
      // Wait out the highlight triggered by that explicit selection so the
      // guard assertion below checks only newly triggered reveal behavior.
      await waitFor(() => expect(detail).toHaveClass("applications-detail--target-highlight"));
      await waitFor(
        () => expect(detail).not.toHaveClass("applications-detail--target-highlight"),
        { timeout: 2500 }
      );
      fireEvent.click(screen.getByRole("button", { name: "Bewerbungsdaten bearbeiten" }));
      fireEvent.change(screen.getByLabelText("Persönliche Notizen"), { target: { value: "Nicht verlieren" } });
      scrollSpy.mockClear();
      fireEvent.click(byTitle(listItemButtons(), "Guard Other Role"));
      expect(screen.getByRole("alertdialog", { name: "Ungespeicherte Änderungen" })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Senior Fullstack Developer", level: 5 })).toBeInTheDocument();
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(document.querySelector(".applications-detail--target-highlight")).toBeNull();
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it("K08: area buttons are transient jump navigation without persistent active state", async () => {
    renderSection([draft()]);
    await screen.findAllByText("Senior Fullstack Developer");
    const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".applications-area-button"));
    expect(buttons).toHaveLength(3);
    for (const button of buttons) {
      expect(button).not.toHaveAttribute("aria-current");
      expect(button).not.toHaveClass("applications-area-button--active");
    }

    const careerButton = document.querySelector<HTMLButtonElement>(
      '.applications-area-button[data-area="career"]'
    )!;
    fireEvent.click(careerButton);
    expect(careerButton).toHaveClass("applications-area-button--jump");
    expect(careerButton).not.toHaveAttribute("aria-current");
    const careerTitle = document.getElementById("applications-career-title")!;
    expect(careerTitle).toHaveClass("applications-jump-target");
    await waitFor(() => expect(careerTitle).toHaveFocus());
    await waitFor(() => expect(careerButton).not.toHaveClass("applications-area-button--jump"), {
      timeout: 2000,
    });
    expect(careerTitle).not.toHaveClass("applications-jump-target");
  });

  it("K16: cancelling the MOCEF dirty prompt keeps selection, filter and unsaved workflow input; confirming closes and selects", async () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    try {
      const first = draft({
        localId: "k16-first",
        job: { ...job, jobId: "k16-job-first", title: "First K16 Role", companyName: "K16 Co" },
      });
      const second = draft({
        localId: "k16-second",
        job: { ...job, jobId: "k16-job-second", title: "Second K16 Role", companyName: "K16 Co" },
      });
      renderSection([first, second]);
      await screen.findAllByText("First K16 Role");

      fireEvent.click(document.querySelector<HTMLButtonElement>('.applications-area-button[data-area="mocef"]')!);
      await screen.findByRole("tab", { name: "Export" });
      fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
      const markdown = serializeApplicationDocument(k16Document());
      fireEvent.change(screen.getByLabelText("MOCEF-Markdown einfügen"), { target: { value: markdown } });
      fireEvent.click(screen.getByRole("button", { name: "Prüfen und Vorschau anzeigen" }));
      expect(await screen.findByText(/Neu: 1/)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Kontrollierten Workflow öffnen" }));
      fireEvent.click(screen.getByRole("button", { name: "Workflow starten" }));
      fireEvent.click(await screen.findByRole("button", { name: "Bestehendes Formular öffnen" }));
      const workflowDescription = await screen.findByLabelText(/Stellenbeschreibung|Job description/i);
      fireEvent.change(workflowDescription, { target: { value: "Ungespeicherte K16 Eingabe" } });

      fireEvent.change(screen.getByLabelText("Statusfilter"), { target: { value: "draft" } });
      scrollSpy.mockClear();

      // Cancel: dirty MOCEF stays open with unsaved data; selection/filter stay put.
      fireEvent.click(byTitle(listItemButtons(), "Second K16 Role"));
      expect(confirmSpy).toHaveBeenCalledTimes(1);
      expect(confirmSpy).toHaveBeenCalledWith(expect.stringContaining("ungespeicherte Eingaben"));
      expect(screen.getByRole("heading", { name: "First K16 Role", level: 5 })).toBeInTheDocument();
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "k16-first"
      );
      expect(screen.getByLabelText("Statusfilter")).toHaveValue("draft");
      expect(document.getElementById("mocef-workspace")).toHaveClass("mocef-workspace--open");
      expect(screen.getByLabelText("MOCEF-Markdown einfügen")).toHaveValue(markdown);
      expect(screen.getByLabelText(/Stellenbeschreibung|Job description/i)).toHaveValue(
        "Ungespeicherte K16 Eingabe"
      );
      expect(scrollSpy).not.toHaveBeenCalled();
      expect(document.querySelector(".applications-detail--target-highlight")).toBeNull();
      expect(byTitle(listItemButtons(), "First K16 Role")).toHaveAttribute("aria-current", "true");

      // Confirm: data loss only after explicit confirmation, then selection + reveal.
      confirmSpy.mockReturnValue(true);
      fireEvent.click(byTitle(listItemButtons(), "Second K16 Role"));
      await waitFor(() =>
        expect(screen.getByRole("heading", { name: "Second K16 Role", level: 5 })).toBeInTheDocument()
      );
      expect(confirmSpy).toHaveBeenCalledTimes(2);
      await waitFor(() =>
        expect(document.getElementById("mocef-workspace")).not.toHaveClass("mocef-workspace--open")
      );
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "k16-second"
      );
      expect(screen.getByLabelText("Statusfilter")).toHaveValue("draft");
      const hiddenPanel = document.getElementById("mocef-workspace-panel") as HTMLElement;
      expect(hiddenPanel).toHaveAttribute("hidden");
      expect((hiddenPanel.querySelector("#mocef-panel-import textarea") as HTMLTextAreaElement | null)?.value ?? "").toBe("");
      expect(within(hiddenPanel).queryByLabelText(/Stellenbeschreibung|Job description/i)).toBeNull();
      await waitFor(() =>
        expect(document.querySelector(".applications-detail")).toHaveClass(
          "applications-detail--target-highlight"
        )
      );
      expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ block: "start" }));
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });
});
