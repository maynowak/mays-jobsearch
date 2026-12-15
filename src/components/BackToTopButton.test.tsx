import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { LangProvider } from "../i18n";
import BackToTopButton, { BACK_TO_TOP_SCROLL_THRESHOLD } from "./BackToTopButton";

function setScrollY(value: number) {
  Object.defineProperty(window, "scrollY", { configurable: true, writable: true, value });
}

function renderButton() {
  return render(
    <LangProvider>
      <BackToTopButton />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  setScrollY(0);
  Object.defineProperty(window, "scrollTo", { configurable: true, writable: true, value: vi.fn() });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn(() => ({
      matches: false,
      media: "",
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })),
  });
});

afterEach(() => {
  cleanup();
  document.querySelectorAll('[role="dialog"]').forEach((node) => node.remove());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("BackToTopButton", () => {
  it("stays hidden below the scroll threshold and appears after meaningful scrolling", async () => {
    renderButton();
    expect(screen.queryByRole("button", { name: "Nach oben" })).toBeNull();

    setScrollY(BACK_TO_TOP_SCROLL_THRESHOLD);
    fireEvent.scroll(window);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Nach oben" })).toBeNull());

    setScrollY(BACK_TO_TOP_SCROLL_THRESHOLD + 1);
    fireEvent.scroll(window);
    const button = await screen.findByRole("button", { name: "Nach oben" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass("back-to-top", "back-to-top--results");

    setScrollY(0);
    fireEvent.scroll(window);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Nach oben" })).toBeNull());
  });

  it("renders inside document.body as a portal and is keyboard focusable", async () => {
    setScrollY(900);
    renderButton();
    const button = await screen.findByRole("button", { name: "Nach oben" });
    expect(button.parentElement).toBe(document.body);
    button.focus();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute("type", "button");
  });

  it("uses the German and English accessible name", async () => {
    setScrollY(900);
    renderButton();
    expect(await screen.findByRole("button", { name: "Nach oben" })).toBeInTheDocument();
    cleanup();

    localStorage.setItem("mj-lang", "en");
    setScrollY(900);
    renderButton();
    expect(await screen.findByRole("button", { name: "Back to top" })).toBeInTheDocument();
  });

  it("hides and removes the button from the focus order while a modal dialog is open", async () => {
    setScrollY(900);
    renderButton();
    expect(await screen.findByRole("button", { name: "Nach oben" })).toBeInTheDocument();

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    document.body.appendChild(dialog);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Nach oben" })).toBeNull());

    dialog.remove();
    expect(await screen.findByRole("button", { name: "Nach oben" })).toBeInTheDocument();
  });

  it("scrolls smoothly by default and immediately when reduced motion is requested", async () => {
    setScrollY(900);
    renderButton();
    let button = await screen.findByRole("button", { name: "Nach oben" });
    fireEvent.click(button);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "smooth" });

    cleanup();
    vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }));
    setScrollY(900);
    renderButton();
    button = await screen.findByRole("button", { name: "Nach oben" });
    fireEvent.click(button);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "auto" });
  });
});
