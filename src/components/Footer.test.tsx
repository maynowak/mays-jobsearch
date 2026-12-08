import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import Footer from "./Footer";
import { appInfo } from "../lib/appInfo";

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
});

describe("LEGAL-IMPRINT-01: Footer mit Legal-Links", () => {
  it("enthält Link zu /impressum mit Text 'Impressum'", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    const imprintLink = screen.getByRole("link", { name: "Impressum" });
    expect(imprintLink).toHaveAttribute("href", "/impressum");
  });

  it("enthält Link zu /datenschutz mit Text 'Datenschutz'", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    const privacyLink = screen.getByRole("link", { name: "Datenschutz" });
    expect(privacyLink).toHaveAttribute("href", "/datenschutz");
  });

  it("enthält Link zu /datenschutzprinzipien mit Text 'Datenschutzprinzipien'", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    const principlesLink = screen.getByRole("link", { name: "Datenschutzprinzipien" });
    expect(principlesLink).toHaveAttribute("href", "/datenschutzprinzipien");
  });

  it("enthält die beiden öffentlichen Produktseiten", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    expect(screen.getByRole("link", { name: "KI-Jobsuche" })).toHaveAttribute("href", "/ki-jobsuche");
    expect(screen.getByRole("link", { name: "Job-Matching" })).toHaveAttribute("href", "/job-matching");
    expect(screen.getByRole("link", { name: "Bewerbungen" })).toHaveAttribute("href", "/bewerbungsverwaltung");
    expect(screen.getByRole("link", { name: "Lebenslauf" })).toHaveAttribute("href", "/lebenslauf-analyse");
    expect(screen.getByRole("link", { name: "ATS-Analyse" })).toHaveAttribute("href", "/ats-analyse");
    expect(screen.getByRole("navigation", { name: "Produktseiten" })).toBeInTheDocument();
  });

  it("englische Produkt-Labels bei EN-Sprache", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    expect(screen.getByRole("link", { name: "AI job search" })).toHaveAttribute("href", "/ki-jobsuche");
    expect(screen.getByRole("link", { name: "Job matching" })).toHaveAttribute("href", "/job-matching");
    expect(screen.getByRole("link", { name: "Applications" })).toHaveAttribute("href", "/bewerbungsverwaltung");
    expect(screen.getByRole("link", { name: "CV analysis" })).toHaveAttribute("href", "/lebenslauf-analyse");
    expect(screen.getByRole("link", { name: "ATS analysis" })).toHaveAttribute("href", "/ats-analyse");
    expect(screen.getByRole("navigation", { name: "Product pages" })).toBeInTheDocument();
  });

  it("Legal-Links sind in nav mit aria-label 'Rechtliche Links'", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    const nav = screen.getByRole("navigation", { name: "Rechtliche Links" });
    expect(nav).toBeInTheDocument();
  });

  it("englische Labels bei EN-Sprache", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    expect(screen.getByRole("link", { name: "Imprint" })).toHaveAttribute("href", "/impressum");
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/datenschutz");
    expect(screen.getByRole("link", { name: "Privacy principles" })).toHaveAttribute("href", "/datenschutzprinzipien");
    expect(screen.getByRole("navigation", { name: "Legal links" })).toBeInTheDocument();
  });

  it("zeigt die eingefrorene Build-Identität aus appInfo", () => {
    render(
      <LangProvider>
        <Footer />
      </LangProvider>
    );

    const version = screen.getByText(new RegExp(appInfo.version));
    expect(version).toBeInTheDocument();
    expect(version.closest('.footer-version')).toHaveTextContent(appInfo.branch);
    expect(version.closest('.footer-version')).toHaveTextContent(appInfo.commitSha);
  });
});

describe("JM-REL-01E: exakte Build-Identität (Reihenfolge, SHA7)", () => {
  const identity = { version: "1.2.3", env: "production", branch: "main", commitSha: "abc1234" };
  const expected = `Version ${identity.version} · ${identity.env} · ${identity.branch} · ${identity.commitSha}`;

  it("rendert version · env · branch · commitSha in exakt dieser Reihenfolge", () => {
    render(
      <LangProvider>
        <Footer info={identity} />
      </LangProvider>
    );

    const paragraph = document.querySelector(".footer-version");
    expect(paragraph?.textContent?.replace(/\s+/g, " ").trim()).toBe(expected);
  });

  it("zeigt die kurze 7-Zeichen-SHA statt einer langen Build-SHA", () => {
    render(
      <LangProvider>
        <Footer info={{ ...identity, commitSha: "a1b2c3d" }} />
      </LangProvider>
    );

    expect(document.querySelector(".footer-version")?.textContent).toMatch(/· a1b2c3d$/);
  });

  it("EN-Sprache ändert die Identitätsreihenfolge nicht", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <Footer info={identity} />
      </LangProvider>
    );

    expect(document.querySelector(".footer-version")?.textContent?.replace(/\s+/g, " ").trim()).toBe(expected);
  });

  it("behält die footer-version-Klasse (Darstellung unverändert)", () => {
    render(
      <LangProvider>
        <Footer info={identity} />
      </LangProvider>
    );

    const paragraph = document.querySelector(".footer-version");
    expect(paragraph?.tagName).toBe("P");
    expect(document.querySelector("footer")?.className).toContain("footer");
  });
});
