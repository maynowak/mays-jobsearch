import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import ApplicationsSection from "./ApplicationsSection";
import {
  createSessionApplication,
  type SessionApplicationV1,
} from "../lib/applications/sessionApplications";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";

const COUNT = 1000;
const BASE_TIME = Date.parse("2026-01-01T00:00:00.000Z");

function syntheticApplications(): SessionApplicationV1[] {
  const applications: SessionApplicationV1[] = [];
  for (let index = 0; index < COUNT; index += 1) {
    const localId = `stress-${index}`;
    const base = createSessionApplication({
      localId,
      now: new Date(BASE_TIME + index * 60 * 60 * 1000).toISOString(),
      coverLetter: `Dear team, application ${index}.`,
      job: {
        jobId: `stress-job-${index}`,
        title: `Synthetic Role ${String(index).padStart(4, "0")}`,
        companyName: `Synthetic Company ${index % 50}`,
        location: ["Berlin"],
        source: ["manual"],
        jobOrigin: "manual",
      },
    });
    if (index % 3 === 0) {
      applications.push({ ...base, status: "submitted" });
    } else if (index % 3 === 1) {
      applications.push({ ...base, status: "rejected" });
    } else {
      applications.push(base);
    }
  }
  return applications;
}

function renderStress(initial: SessionApplicationV1[]) {
  const repository = createSessionApplicationRepository({ initial });
  return render(
    <LangProvider>
      <ApplicationsSection repository={repository} storageMode="session" />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/");
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("JM-CAREER-DASHBOARD-ANALYTICS-01L — 1000 application scalability", () => {
  it(
    "renders, selects, filters and sorts 1000 synthetic applications within the jsdom budget",
    async () => {
      const apps = syntheticApplications();
      const renderStarted = performance.now();
      renderStress(apps);

      await waitFor(
        () =>
          expect(document.querySelectorAll(".applications-list__item")).toHaveLength(COUNT),
        { timeout: 25000 }
      );
      const renderMs = performance.now() - renderStarted;
      console.info(`[01L stress] rendered ${COUNT} applications in ${renderMs.toFixed(1)}ms`);
      expect(renderMs).toBeLessThan(5000);

      const list = document.querySelector<HTMLElement>(".applications-list")!;
      expect(list).toHaveAttribute("tabindex", "0");
      expect(list).toHaveAttribute("aria-label", "Bewerbungsliste");
      const metricValues = Array.from(
        document.querySelectorAll<HTMLElement>(".applications-metric-card strong")
      ).map((node) => node.textContent);
      expect(metricValues).toContain(String(COUNT));

      const targetButton = Array.from(
        document.querySelectorAll<HTMLButtonElement>(".applications-list__item")
      ).find((button) => button.textContent?.includes("Synthetic Role 0876"));
      expect(targetButton).toBeTruthy();
      const selectStarted = performance.now();
      fireEvent.click(targetButton!);
      await waitFor(
        () =>
          expect(document.querySelector(".applications-detail")).toHaveAttribute(
            "data-application-id",
            "stress-876"
          ),
        { timeout: 5000 }
      );
      const selectMs = performance.now() - selectStarted;
      await waitFor(() =>
        expect(
          screen.getByRole("heading", { name: "Synthetic Role 0876", level: 5 })
        ).toBeInTheDocument()
      );
      expect(document.querySelector(".applications-layout")).toHaveAttribute(
        "data-mobile-pane",
        "detail"
      );

      // 1000 applications with index % 3 === 0 -> 334 submitted applications.
      fireEvent.change(screen.getByLabelText("Statusfilter"), {
        target: { value: "submitted" },
      });
      await waitFor(
        () =>
          expect(document.querySelectorAll(".applications-list__item")).toHaveLength(334),
        { timeout: 8000 }
      );
      expect(
        document.querySelector(".applications-detail")
      ).toHaveAttribute("data-application-id", "stress-876");

      fireEvent.change(screen.getByLabelText("Nach Datum sortieren"), {
        target: { value: "oldest" },
      });
      await waitFor(() =>
        expect(
          document.querySelector<HTMLElement>(".applications-list__item strong")?.textContent
        ).toBe("Synthetic Role 0000")
      );
      expect(document.querySelector(".applications-detail")).toHaveAttribute(
        "data-application-id",
        "stress-876"
      );
      expect(list).toBeInTheDocument();

      const totalMs = performance.now() - renderStarted;
      console.info(
        `[01L stress] render=${renderMs.toFixed(1)}ms select=${selectMs.toFixed(1)}ms total=${totalMs.toFixed(1)}ms`
      );
      expect(totalMs).toBeLessThan(20000);
    },
    30000
  );
});
