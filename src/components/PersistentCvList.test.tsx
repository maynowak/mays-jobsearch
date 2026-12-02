import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import PersistentCvList from "./PersistentCvList";
import type { CvConsentState, PersistentCv } from "../lib/cvStorageApi";

function consent(status: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN"): CvConsentState {
  return {
    consent: {
      purpose: "cv-storage",
      status,
      noticeVersion: "1.0",
      grantedAt: null,
      withdrawnAt: null,
      version: 1,
      specialCategoriesConsent: false,
      specialCategories: [],
      externalTextVersion: null,
      externalTextSha256: null,
    },
    noticeVersion: "1.0",
    noticeState: "DRAFT",
    noticeApproved: false,
    acceptedForNewGrant: true,
    grantAllowed: true,
    noticeReason: null,
    textVersion: "cv-storage-consent-2026-11-08-v1",
    textHash: "test",
    textState: "APPROVED",
    textMapped: true,
    textApproved: true,
    textReason: null,
    specialCategoriesConsent: false,
    specialCategories: [],
    externalTextVersion: null,
    externalTextSha256: null,
  };
}

function cv(overrides: Partial<PersistentCv> = {}): PersistentCv {
  return {
    cvId: "cv-1",
    filename: "Lebenslauf.pdf",
    contentType: "application/pdf",
    processingStatus: "ready",
    sizeBytes: 2048,
    documentId: "doc-1",
    createdAt: "2026-11-08T10:00:00Z",
    updatedAt: "2026-11-08T10:00:00Z",
    version: 2,
    ...overrides,
  };
}

function renderList(overrides: Record<string, unknown> = {}) {
  return render(
    <LangProvider>
      <PersistentCvList
        documents={[cv()]}
        consent={consent("GRANTED")}
        loading={false}
        consentLoading={false}
        busy={false}
        error={null}
        notice={null}
        onUpload={vi.fn(async () => true)}
        onDownload={vi.fn(async () => undefined)}
        onDelete={vi.fn(async () => true)}
        onGrantConsent={vi.fn(async () => true)}
        onWithdrawConsent={vi.fn(async () => true)}
        {...overrides}
      />
    </LangProvider>
  );
}

beforeEach(() => localStorage.setItem("mj-lang", "de"));
afterEach(() => cleanup());

describe("PersistentCvList", () => {
  it("shows a granted consent, storage status, download and delete", async () => {
    const onDownload = vi.fn(async () => undefined);
    const onDelete = vi.fn(async () => true);
    renderList({ onDownload, onDelete });

    expect(screen.getByText("Dauerhaft gespeicherte Lebensläufe")).toBeInTheDocument();
    expect(screen.getAllByText("Dauerhaft gespeichert").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Herunterladen" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Herunterladen" }));
    await waitFor(() => expect(onDownload).toHaveBeenCalledWith("cv-1"));

    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Lebenslauf.pdf");
    fireEvent.click(screen.getByRole("button", { name: "Dauerhaft löschen" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith("cv-1"));
  });

  it("hides a card from the current view without deleting it", () => {
    const onDelete = vi.fn(async () => true);
    renderList({ onDelete });

    fireEvent.click(screen.getByRole("button", { name: "Aus aktueller Ansicht entfernen" }));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.queryByText("Lebenslauf.pdf")).toBeNull();
    expect(screen.getByText(/Alle gespeicherten Lebensläufe sind aus dieser Ansicht entfernt/)).toBeInTheDocument();
  });

  it("cancels a delete without calling the API and keeps the card", async () => {
    const onDelete = vi.fn(async () => true);
    renderList({ onDelete });

    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent("Lebenslauf.pdf");
    fireEvent.click(screen.getByRole("button", { name: "Abbrechen" }));

    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText("Lebenslauf.pdf")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("keeps the delete confirmation and error when the API rejects deletion", async () => {
    const onDelete = vi.fn(async () => false);
    renderList({ onDelete, error: "Löschen fehlgeschlagen" });

    fireEvent.click(screen.getByRole("button", { name: "Löschen" }));
    fireEvent.click(screen.getByRole("button", { name: "Dauerhaft löschen" }));
    await waitFor(() => expect(onDelete).toHaveBeenCalledWith("cv-1"));

    expect(screen.getByRole("alert")).toHaveTextContent("Löschen fehlgeschlagen");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("requires the explicit consent checkbox before granting", () => {
    const onGrantConsent = vi.fn(async () => true);
    renderList({ consent: consent("NOT_GRANTED"), onGrantConsent });

    const button = screen.getByRole("button", { name: "CV-Speicherfreigabe erteilen" });
    expect(button).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onGrantConsent).toHaveBeenCalled();
  });

  it("rejects an empty PDF before any BFF upload", async () => {
    const onUpload = vi.fn(async () => true);
    const { container } = renderList({ onUpload });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const empty = new File([], "leer.pdf", { type: "application/pdf" });
    fireEvent.change(input, { target: { files: [empty] } });
    expect(await screen.findByRole("alert")).toHaveTextContent(/leer \(0 Byte\)/);
    expect(onUpload).not.toHaveBeenCalled();
  });

  it("aligns the durable CV capacity with the Jobsearch limit of 10", () => {
    const documents = Array.from({ length: 10 }, (_, index) =>
      cv({ cvId: `cv-${index}`, filename: `Lebenslauf-${index}.pdf` })
    );
    renderList({ documents });
    expect(screen.getByText(/Maximal 10 dauerhaft gespeicherte Lebensläufe/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lebenslauf dauerhaft hochladen" })).toBeDisabled();
  });

  it("processes a ready durable CV through the existing workflow handoff", async () => {
    const onProcess = vi.fn(async () => undefined);
    renderList({ onProcess });

    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten Lebenslauf.pdf" }));
    await waitFor(() => expect(onProcess).toHaveBeenCalledWith(cv()));
    expect(await screen.findByText("In den bestehenden CV-Workflow übernommen.")).toBeInTheDocument();
  });

  it("selects a ready durable CV directly without processing it", async () => {
    const onSelect = vi.fn();
    const onProcess = vi.fn(async () => undefined);
    renderList({ onSelect, onProcess, selectedCvId: null });

    fireEvent.click(screen.getByRole("button", { name: "Profile auswählen" }));
    expect(onSelect).toHaveBeenCalledWith(cv());
    expect(onProcess).not.toHaveBeenCalled();
  });

  it("marks the selected durable CV and disables selection without search consent", () => {
    const onSelect = vi.fn();
    renderList({ onSelect, selectedCvId: "cv-1" });
    expect(screen.getByRole("button", { name: "Ausgewählt" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    cleanup();
    renderList({ onSelect, canSelect: false });
    expect(screen.getByRole("button", { name: "Profile auswählen" })).toBeDisabled();
    expect(screen.getByText("Die dauerhafte Suchprofil-Speicherung ist nicht aktiv.")).toBeInTheDocument();
  });

  it("shows a retry action when loading the durable CV fails", async () => {
    const onProcess = vi.fn()
      .mockRejectedValueOnce(new Error("Download fehlgeschlagen"))
      .mockResolvedValueOnce(undefined);
    renderList({ onProcess });

    fireEvent.click(screen.getByRole("button", { name: "Verarbeiten Lebenslauf.pdf" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Download fehlgeschlagen");
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    await waitFor(() => expect(onProcess).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("In den bestehenden CV-Workflow übernommen.")).toBeInTheDocument();
  });

  it("disables download until the upload is ready", () => {
    renderList({ documents: [cv({ processingStatus: "pending", sizeBytes: undefined })] });
    expect(screen.getByText("Upload ausstehend")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Herunterladen" })).toBeDisabled();
  });
});

  it("shows RIS profile counts from the provided loader", async () => {
    const onLoadProfileCounts = vi.fn(async () => ({ searchProfiles: 2, atsProfiles: 3 }));
    renderList({ onLoadProfileCounts });

    await waitFor(() => expect(onLoadProfileCounts).toHaveBeenCalledWith("cv-1"));
    expect(await screen.findByText("2 Suchprofile · 3 ATS-Profile")).toBeInTheDocument();
  });

  it("does not show a provisional zero while profile counts are loading", async () => {
    let resolveCounts: ((value: { searchProfiles: number; atsProfiles: number }) => void) | undefined;
    const onLoadProfileCounts = vi.fn(
      () => new Promise<{ searchProfiles: number; atsProfiles: number }>((resolve) => {
        resolveCounts = resolve;
      })
    );
    renderList({ onLoadProfileCounts });

    expect(await screen.findByText("Such- und ATS-Profile werden geladen …")).toBeInTheDocument();
    expect(screen.queryByText("0 Suchprofile · 0 ATS-Profile")).toBeNull();
    resolveCounts?.({ searchProfiles: 2, atsProfiles: 1 });
    expect(await screen.findByText("2 Suchprofile · 1 ATS-Profil")).toBeInTheDocument();
  });

  it("retries failed profile counts for the same CV", async () => {
    const onLoadProfileCounts = vi.fn()
      .mockRejectedValueOnce(new Error("counts unavailable"))
      .mockResolvedValueOnce({ searchProfiles: 0, atsProfiles: 0 });
    renderList({ onLoadProfileCounts });

    expect(await screen.findByText(/Profile konnten nicht geladen werden/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(await screen.findByText("Noch keine Such- oder ATS-Profile.")).toBeInTheDocument();
    expect(onLoadProfileCounts).toHaveBeenCalledTimes(2);
  });

describe("JM-CONSENT-MOBILE-UX-01: CV-Einwilligungsstatus", () => {
  it("zeigt eine fehlende Zustimmung als Statuszeile mit Erklärung", () => {
    renderList({ consent: consent("NOT_GRANTED") });
    const line = document.querySelector(".consent-status-line");
    expect(line).toBeTruthy();
    expect(line?.getAttribute("data-status")).toBe("required");
    expect(line).toHaveTextContent("Für diese Funktion benötigen wir deine Zustimmung.");
    expect(line).toHaveTextContent("Status: Nicht erteilt");
  });

  it("erklärt eine gesperrte Checkbox, bevor sie erscheint", () => {
    const blocked = { ...consent("NOT_GRANTED"), grantAllowed: false };
    renderList({ consent: blocked });

    const explanation = screen.getByText(/CV-Speicherung ist nicht verfügbar/);
    const checkbox = screen.getByRole("checkbox", { name: /Art\. 9 Abs\. 2 lit\. a DSGVO/ });
    expect(
      explanation.compareDocumentPosition(checkbox) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(checkbox).toBeDisabled();
  });

  it("zeigt während der Statusabfrage einen Ladezustand", () => {
    renderList({ consent: null, consentLoading: true });
    const line = document.querySelector(".consent-status-line");
    expect(line?.getAttribute("data-status")).toBe("checking");
    expect(line).toHaveTextContent("Deine Datenschutzeinstellungen werden überprüft.");
  });
});
