import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";

describe("MOCEF workspace and help", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); vi.restoreAllMocks(); });

  it("opens the workspace and help dialog only on explicit action", async () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    expect(screen.getByRole("tab", { name: "Export" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hey, guck mal!" }));
    expect(await screen.findByRole("dialog", { name: /Hey, guck mal/i })).toBeInTheDocument();
    expect(screen.getByAltText(/MOCEF-Infografik/i)).toHaveAttribute("src", "/images/mocef/mocef-career-intelligence-overview.webp");
    fireEvent.click(screen.getByRole("button", { name: "Hilfe schließen" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
