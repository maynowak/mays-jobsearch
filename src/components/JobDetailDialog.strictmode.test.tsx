import { StrictMode } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LangProvider } from "../i18n";
import JobDetailDialog from "./JobDetailDialog";
import type { Job } from "../types";

vi.mock("../api", () => ({ fetchJobDetails: vi.fn() }));

import { fetchJobDetails } from "../api";

const LOADED = `${"Anfang der Stellenbeschreibung. ".repeat(30)}ENDE der Stellenbeschreibung.`;

function baJob(): Job {
  return {
    slug: "jd-strict",
    title: "Bäckerei-Fachkraft",
    company_name: "Nordlicht GmbH",
    location: ["Berlin"],
    remote: false,
    tags: [],
    url: "https://example.invalid/job/strict",
    source: ["arbeitsagentur"],
    description: "",
    descriptionPlain: "",
  } as Job;
}

describe("JobDetailDialog - StrictMode (BA-10)", () => {
  beforeEach(() => {
    localStorage.setItem("mj-lang", "de");
    vi.mocked(fetchJobDetails).mockReset();
    vi.mocked(fetchJobDetails).mockResolvedValue({ jobs: { "jd-strict": { ...baJob(), description: LOADED, descriptionPlain: LOADED } }, meta: { enrichedCount: 1 } } as never);
  });
  afterEach(() => cleanup());

  it("auto-loads a missing BA description exactly once under StrictMode", async () => {
    render(
      <StrictMode>
        <LangProvider>
          <JobDetailDialog job={baJob()} onClose={() => undefined} />
        </LangProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText(/ENDE der Stellenbeschreibung/)).toBeTruthy());
    expect(vi.mocked(fetchJobDetails).mock.calls.length).toBe(1);
  });

  it("does not re-request when the same job is opened twice in one mount cycle", async () => {
    const { unmount } = render(
      <StrictMode>
        <LangProvider>
          <JobDetailDialog job={baJob()} onClose={() => undefined} />
        </LangProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalledTimes(1));
    unmount();
    cleanup();
    vi.mocked(fetchJobDetails).mockClear();
    render(
      <StrictMode>
        <LangProvider>
          <JobDetailDialog job={baJob()} onClose={() => undefined} />
        </LangProvider>
      </StrictMode>,
    );
    await waitFor(() => expect(fetchJobDetails).toHaveBeenCalled());
    expect(vi.mocked(fetchJobDetails).mock.calls.length).toBe(1);
  });
});
