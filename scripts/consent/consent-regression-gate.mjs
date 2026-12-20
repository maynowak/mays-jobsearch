#!/usr/bin/env node
// JM-CONSENT-REGRESSION-PROTECTION-01 — Consent-Regressionsgate.
//
// Gibt das explizite R01–R20-Manifest aus, prüft, dass jede referenzierte
// Testdatei existiert, führt die fest verdrahtete Vitest-Dateiliste aus und
// startet danach das Playwright-Gate `tests/e2e/jm-consent-regression-gate-01.mjs`.
//
// Bewusst KEINE Globs und KEIN Still-Skip: fehlt eine Datei oder schlägt eine
// Stufe fehl, endet das Gate sofort mit Exitcode ungleich 0.
//
// Run: npm run test:consent-regression

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");

const E2E_FILE = "tests/e2e/jm-consent-regression-gate-01.mjs";

/**
 * R01–R20: kurze Labels + konkrete Testdateien, die den jeweiligen Vertrag
 * abdecken. Alle Dateien liegen in der festen Vitest-Liste oder sind das E2E.
 */
const MANIFEST = [
  { id: "R01", label: "Primäre Allowlist bleibt wirksam", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-consents.test.mjs"] },
  { id: "R02", label: "Additive Allowlist bleibt wirksam", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"] },
  { id: "R03", label: "Union beider Allowlists funktioniert", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"] },
  { id: "R04", label: "Fehlende Freigabe bleibt fail-closed", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-applications.test.mjs"] },
  { id: "R05", label: "Keine Wildcards oder VITE-Secret-Exposition", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-boundary.test.mjs"] },
  { id: "R06", label: "Fehlende Authentifizierung ergibt 401", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", E2E_FILE] },
  { id: "R07", label: "Nicht freigegebene Identität ergibt 403", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-applications.test.mjs", E2E_FILE] },
  { id: "R08", label: "Freigegebene Identität kann Consent-Status laden", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", E2E_FILE] },
  { id: "R09", label: "Manuelle Zustimmung funktioniert", coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/consent-regression-gate.test.mjs", E2E_FILE] },
  { id: "R10", label: "Reload erhält den Consent-Nachweis", coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE] },
  { id: "R11", label: "Widerruf funktioniert", coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/ris-consents.test.mjs", E2E_FILE] },
  { id: "R12", label: "Erneute Zustimmung funktioniert", coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/ris-consents.test.mjs", E2E_FILE] },
  { id: "R13", label: "Identitätswechsel verwirft alte Consent-Zustände", coverage: ["src/components/StorageConsentLive.test.tsx"] },
  { id: "R14", label: "Fehlgeschlagene Statusabfrage sperrt Schreibaktionen", coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE] },
  { id: "R15", label: "Keine falsche Textversions-Fehlermeldung bei 401/403/503", coverage: ["src/components/StorageConsentLive.test.tsx", "src/lib/consentResult.test.ts", E2E_FILE] },
  { id: "R16", label: "Keine automatische Zustimmung", coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE] },
  { id: "R17", label: "Art.-9- und serverseitige Proof-Gates bleiben erhalten", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", "src/components/StorageConsentLive.test.tsx", E2E_FILE] },
  { id: "R18", label: "Bestehende Benutzerberechtigungen bleiben erhalten", coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"] },
  { id: "R19", label: "CV-, Bewerbungs- und Suchprofil-Consent regressionsfrei", coverage: ["tests/api/ris-cvs.test.mjs", "tests/api/ris-applications.test.mjs", "tests/api/ris-search-profiles.test.mjs", "tests/api/ris-config-separation.test.mjs", "src/components/StorageConsentSection.active.test.tsx", "src/components/StorageConsentSection.privacyCenter.test.tsx", "src/components/CvConsentGate.test.tsx", "src/components/PersistentCvList.consentUx.test.tsx", "src/lib/cvStorageConsent.test.ts", "src/lib/searchProfileStorageConsent.test.ts", "src/lib/cvStorageApi.test.ts"] },
  { id: "R20", label: "Demo-/Gastmodus bleibt ohne RIS-Schreibzugriff", coverage: [E2E_FILE, "src/lib/demoMode.test.ts"] },
];

/**
 * Fest verdrahtete Vitest-Dateiliste. Reihenfolge: API/BFF-Verträge zuerst,
 * danach Frontend-Flächen und Consent-Bibliotheken.
 */
const VITEST_FILES = [
  "tests/api/consent-regression-gate.test.mjs",
  "tests/api/ris-allowlist-additional.test.mjs",
  "tests/api/ris-consents.test.mjs",
  "tests/api/ris-config-separation.test.mjs",
  "tests/api/ris-boundary.test.mjs",
  "tests/api/ris-routing.test.mjs",
  "tests/api/ris-cvs.test.mjs",
  "tests/api/ris-applications.test.mjs",
  "tests/api/ris-search-profiles.test.mjs",
  "src/components/StorageConsentLive.test.tsx",
  "src/components/StorageConsentSection.test.tsx",
  "src/components/StorageConsentSection.active.test.tsx",
  "src/components/StorageConsentSection.privacyCenter.test.tsx",
  "src/components/PrivacyConsentArea.test.tsx",
  "src/components/StorageConsentOverview.test.tsx",
  "src/components/CvConsentGate.test.tsx",
  "src/components/PersistentCvList.consentUx.test.tsx",
  "src/lib/consentResult.test.ts",
  "src/lib/consentStatus.test.ts",
  "src/lib/storageConsent.test.ts",
  "src/lib/cvStorageConsent.test.ts",
  "src/lib/searchProfileStorageConsent.test.ts",
  "src/lib/storageConsentDisplay.test.ts",
  "src/lib/cvStorageApi.test.ts",
  "src/lib/usePersistentCvStorage.test.tsx",
  "src/lib/demoMode.test.ts",
];

function missingFiles(files) {
  return files.filter((file) => !existsSync(resolve(repoRoot, file)));
}

function runLocal(command, args, label) {
  return new Promise((resolvePromise) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      stdio: "inherit",
      env: process.env,
    });
    child.on("error", (error) => {
      console.error(`${label}: spawn failed: ${error.message}`);
      resolvePromise(1);
    });
    child.on("exit", (code, signal) => {
      if (signal) {
        console.error(`${label}: terminated by signal ${signal}`);
        resolvePromise(1);
        return;
      }
      resolvePromise(code ?? 1);
    });
  });
}

async function main() {
  console.log("Consent regression gate — R01–R20 manifest");
  for (const entry of MANIFEST) {
    console.log(`  ${entry.id} · ${entry.label}`);
    console.log(`       coverage: ${entry.coverage.join(", ")}`);
  }
  console.log(`Manifest entries: ${MANIFEST.length}`);
  console.log(`Explicit Vitest files (${VITEST_FILES.length}):`);
  for (const file of VITEST_FILES) console.log(`  - ${file}`);
  console.log(`Playwright E2E: ${E2E_FILE}`);

  // Jede Manifest-Referenz und jede auszuführende Datei muss existieren.
  const manifestCoverage = [...new Set(MANIFEST.flatMap((entry) => entry.coverage))];
  const missing = [
    ...new Set([
      ...missingFiles(manifestCoverage),
      ...missingFiles(VITEST_FILES),
      ...missingFiles([E2E_FILE]),
    ]),
  ];
  if (missing.length > 0) {
    console.error(
      `Consent regression gate: missing required test file(s):\n${missing
        .map((file) => `  - ${file}`)
        .join("\n")}`
    );
    return 1;
  }

  const runnable = new Set([...VITEST_FILES, E2E_FILE]);
  const unboundCoverage = [...new Set(MANIFEST.flatMap((entry) => entry.coverage))].filter(
    (file) => !runnable.has(file)
  );
  if (unboundCoverage.length > 0) {
    console.error(
      `Consent regression gate: manifest coverage not executed by gate:\n${unboundCoverage
        .map((file) => `  - ${file}`)
        .join("\n")}`
    );
    return 1;
  }

  const vitestEntry = resolve(repoRoot, "node_modules/vitest/vitest.mjs");
  if (!existsSync(vitestEntry)) {
    console.error(`Consent regression gate: local Vitest entry missing: ${vitestEntry}`);
    return 1;
  }

  console.log("\n=== Stage 1: Vitest (explicit file list) ===");
  const vitestCode = await runLocal(
    process.execPath,
    [vitestEntry, "run", ...VITEST_FILES],
    "vitest"
  );
  if (vitestCode !== 0) {
    console.error(`Consent regression gate: Vitest failed with exit code ${vitestCode}.`);
    return vitestCode;
  }

  console.log("\n=== Stage 2: Playwright consent regression E2E ===");
  const e2eCode = await runLocal(
    process.execPath,
    [resolve(repoRoot, E2E_FILE)],
    "consent-regression-e2e"
  );
  if (e2eCode !== 0) {
    console.error(`Consent regression gate: Playwright E2E failed with exit code ${e2eCode}.`);
    return e2eCode;
  }

  console.log("\nConsent regression gate: PASS");
  return 0;
}

const exitCode = await main();
process.exitCode = exitCode === 0 ? 0 : exitCode || 1;
