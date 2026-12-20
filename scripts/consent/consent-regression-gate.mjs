#!/usr/bin/env node
// JM-CONSENT-REGRESSION-PROTECTION-01 — Consent-Regressionsgate.
//
// Gibt das explizite R01–R20-Manifest aus, prüft, dass jede referenzierte
// Testdatei existiert und jeder Marker (Datei + konkreter Testtitel/Check)
// tatsächlich in einer ausgeführten Testdatei bzw. im E2E vorkommt, führt die
// fest verdrahtete Vitest-Dateiliste aus und startet danach das Playwright-Gate
// `tests/e2e/jm-consent-regression-gate-01.mjs`.
//
// Bewusst KEINE Globs und KEIN Still-Skip: fehlt eine Datei, ein Marker oder
// schlägt eine Stufe fehl, endet das Gate sofort mit Exitcode ungleich 0.
//
// Run: npm run test:consent-regression

import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");

const E2E_FILE = "tests/e2e/jm-consent-regression-gate-01.mjs";

/**
 * R01–R20: kurze Labels, konkrete Testdateien und Marker (Datei + exakter
 * Testtitel, Assertion-/Check-String oder eindeutiger Testidentifier), die den
 * jeweiligen Vertrag in der ausgeführten Datei verankern. Alle Dateien liegen
 * in der festen Vitest-Liste oder sind das E2E.
 */
const MANIFEST = [
  {
    id: "R01",
    label: "Primäre Allowlist bleibt wirksam",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-consents.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R01: primary RIS_TEST_USER_ALLOWLIST identity gets an active approved notice/text" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "parses the existing allowlist exactly as before (trim, separators, trailing slash, invalid entries)" },
    ],
  },
  {
    id: "R02",
    label: "Additive Allowlist bleibt wirksam",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R02: RIS_TEST_USER_ALLOWLIST_ADDITIONAL alone allows an identity" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "works when only the additive variable is set" },
    ],
  },
  {
    id: "R03",
    label: "Union beider Allowlists funktioniert",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R03: primary and additive allowlists union both identities" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "unions distinct entries from both variables" },
    ],
  },
  {
    id: "R04",
    label: "Fehlende Freigabe bleibt fail-closed",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-applications.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R04/R07: no allowlist or identity outside the union gets 403 test_user_not_allowed with zero RIS calls" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "keeps fail-closed behaviour when both allowlists are empty" },
      { file: "tests/api/ris-applications.test.mjs", text: "verweigert den Zugriff ohne Allowlist (fail-closed)" },
    ],
  },
  {
    id: "R05",
    label: "Keine Wildcards oder VITE-Secret-Exposition",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs", "tests/api/ris-boundary.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R05: literal * in allowlist entries is not treated as a wildcard" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "grants no wildcard semantics from either source" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "never reads VITE_-prefixed variants" },
      { file: "tests/api/ris-boundary.test.mjs", text: "keeps the partner credential server-side only" },
    ],
  },
  {
    id: "R06",
    label: "Fehlende Authentifizierung ergibt 401",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", E2E_FILE],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R06: missing token returns 401 unauthenticated without upstream calls" },
      { file: "tests/api/ris-consents.test.mjs", text: "lehnt ohne Token ab" },
      { file: E2E_FILE, text: 'scenario("gate-get-401"' },
    ],
  },
  {
    id: "R07",
    label: "Nicht freigegebene Identität ergibt 403",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-applications.test.mjs", E2E_FILE],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R07: wrong sub is denied with 403 and zero RIS calls" },
      { file: "tests/api/ris-applications.test.mjs", text: "verweigert einen nicht erlaubten Testbenutzer" },
      { file: E2E_FILE, text: 'scenario("gate-get-403"' },
    ],
  },
  {
    id: "R08",
    label: "Freigegebene Identität kann Consent-Status laden",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", E2E_FILE],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R08: allowed identity GET returns APPROVED notice and mapped approved text" },
      { file: "tests/api/ris-consents.test.mjs", text: "gibt eine APPROVED-Notice frei (RIS GRANTABLE_NOTICE_STATES)" },
      { file: E2E_FILE, text: "GET exposes APPROVED notice and v4 text mapping" },
    ],
  },
  {
    id: "R09",
    label: "Manuelle Zustimmung funktioniert",
    coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/consent-regression-gate.test.mjs", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "sendet nur die Art.-9-Entscheidung an den BFF, nicht Version, Hash oder Kategorien" },
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R17: valid manual grant POST sends server-owned notice/text proof and returns GRANTED" },
      { file: E2E_FILE, text: "grant enabled after Art.9" },
      { file: E2E_FILE, text: "exactly one grant write" },
    ],
  },
  {
    id: "R10",
    label: "Reload erhält den Consent-Nachweis",
    coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "zeigt eine bereits erteilte Art.-9-Einwilligung nach Reload als bestätigt" },
      { file: E2E_FILE, text: "granted proof persists after reload" },
    ],
  },
  {
    id: "R11",
    label: "Widerruf funktioniert",
    coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/ris-consents.test.mjs", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "erlaubt den Widerruf weiterhin, ruft den BFF auf und setzt die Art.-9-Einwilligung zurück" },
      { file: "tests/api/ris-consents.test.mjs", text: "erlaubt den Widerruf auch bei gesperrtem Grant" },
      { file: E2E_FILE, text: "withdraw success message" },
    ],
  },
  {
    id: "R12",
    label: "Erneute Zustimmung funktioniert",
    coverage: ["src/components/StorageConsentLive.test.tsx", "tests/api/ris-consents.test.mjs", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "R12: ermöglicht nach Widerruf eine erneute Zustimmung mit frischem Art.-9-Haken" },
      { file: E2E_FILE, text: "exactly three writes after regrant" },
      { file: E2E_FILE, text: "regranted proof persists after reload" },
    ],
  },
  {
    id: "R13",
    label: "Identitätswechsel verwirft alte Consent-Zustände",
    coverage: ["src/components/StorageConsentLive.test.tsx"],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "verwirft Status und Meldungen beim Kontowechsel" },
      { file: "src/components/StorageConsentLive.test.tsx", text: "verwirft nach fehlgeschlagenem Statusabruf (403) Nachweis und Aktionen des vorherigen Kontos" },
      { file: "src/components/StorageConsentLive.test.tsx", text: "sperrt nach fehlgeschlagenem Statusabruf (403) Checkbox und Zustimmungs-Button des neuen Kontos" },
    ],
  },
  {
    id: "R14",
    label: "Fehlgeschlagene Statusabfrage sperrt Schreibaktionen",
    coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "R14/R15: zeigt bei nicht erreichbarem Dienst (503) die Dienst-Meldung ohne falsche Textfassungs-Hinweise" },
      { file: E2E_FILE, text: 'scenario("gate-get-503"' },
    ],
  },
  {
    id: "R15",
    label: "Keine falsche Textversions-Fehlermeldung bei 401/403/503",
    coverage: ["src/components/StorageConsentLive.test.tsx", "src/lib/consentResult.test.ts", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "R15: zeigt bei abgelaufener Sitzung (401) die Anmelde-Meldung ohne falsche Textfassungs-Hinweise" },
      { file: "src/lib/consentResult.test.ts", text: "ordnet Fehler der Statusabfrage nach ihrer Ursache zu" },
      { file: "src/lib/consentResult.test.ts", text: "behauptet bei unbekannten Statusfehlern keine Freigabe der Textfassung" },
      { file: E2E_FILE, text: "assertNoFalseTextClaims" },
    ],
  },
  {
    id: "R16",
    label: "Keine automatische Zustimmung",
    coverage: ["src/components/StorageConsentLive.test.tsx", E2E_FILE],
    markers: [
      { file: "src/components/StorageConsentLive.test.tsx", text: "R16: sendet nach erfolgreichem Laden ohne Benutzeraktion keine POST-Anfrage" },
      { file: E2E_FILE, text: "zero writes before manual click" },
    ],
  },
  {
    id: "R17",
    label: "Art.-9- und serverseitige Proof-Gates bleiben erhalten",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-consents.test.mjs", "src/components/StorageConsentLive.test.tsx", E2E_FILE],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R17: POST without explicit Art. 9 consent is rejected with 422 and zero RIS POSTs" },
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R17: valid manual grant POST sends server-owned notice/text proof and returns GRANTED" },
      { file: "tests/api/ris-consents.test.mjs", text: "weist einen Grant ohne ausdrückliche Art.-9-Einwilligung vor dem RIS-Aufruf ab" },
      { file: "src/components/StorageConsentLive.test.tsx", text: "sperrt die Zustimmung, bis die Art.-9-Einwilligung ausdrücklich gesetzt ist" },
      { file: E2E_FILE, text: "grant disabled until Art.9" },
      { file: E2E_FILE, text: "all grant bodies free of client proof fields" },
    ],
  },
  {
    id: "R18",
    label: "Bestehende Benutzerberechtigungen bleiben erhalten",
    coverage: ["tests/api/consent-regression-gate.test.mjs", "tests/api/ris-allowlist-additional.test.mjs"],
    markers: [
      { file: "tests/api/consent-regression-gate.test.mjs", text: "R18: additive allowlist config does not remove primary permission" },
      { file: "tests/api/ris-allowlist-additional.test.mjs", text: "cannot remove, weaken or duplicate existing entries" },
    ],
  },
  {
    id: "R19",
    label: "CV-, Bewerbungs- und Suchprofil-Consent regressionsfrei",
    coverage: ["tests/api/ris-cvs.test.mjs", "tests/api/ris-applications.test.mjs", "tests/api/ris-search-profiles.test.mjs", "tests/api/ris-config-separation.test.mjs", "src/components/StorageConsentSection.active.test.tsx", "src/components/StorageConsentSection.privacyCenter.test.tsx", "src/components/CvConsentGate.test.tsx", "src/components/PersistentCvList.consentUx.test.tsx", "src/lib/cvStorageConsent.test.ts", "src/lib/searchProfileStorageConsent.test.ts", "src/lib/cvStorageApi.test.ts"],
    markers: [
      { file: "tests/api/ris-cvs.test.mjs", text: "verwendet den separaten cv-storage-Purpose und Text-Mapping" },
      { file: "tests/api/ris-applications.test.mjs", text: "blocks writes without GRANTED server-side consent and makes no application write" },
      { file: "tests/api/ris-search-profiles.test.mjs", text: "verwendet den separaten Purpose und blockiert DRAFT ohne synthetische Freigabe" },
      { file: "tests/api/ris-config-separation.test.mjs", text: "beide aktiviert" },
      { file: "src/components/StorageConsentSection.active.test.tsx", text: "shows the separate CV storage purpose as granted" },
      { file: "src/components/StorageConsentSection.privacyCenter.test.tsx", text: "renders a dedicated section for every existing consent" },
      { file: "src/components/CvConsentGate.test.tsx", text: "Zustand Checkbox unchecked -> Button 'Verarbeitung erlauben' disabled" },
      { file: "src/components/PersistentCvList.consentUx.test.tsx", text: "verlinkt bei fehlender CV-Freigabe direkt zu den Einwilligungen" },
      { file: "src/lib/cvStorageConsent.test.ts", text: "is separate from ApplicationV1 and includes the Art. 9 categories" },
      { file: "src/lib/searchProfileStorageConsent.test.ts", text: "covers all three profile types, AWS storage and the AI boundary" },
      { file: "src/lib/cvStorageApi.test.ts", text: "always sends the PDF content type for mobile files with generic MIME" },
    ],
  },
  {
    id: "R20",
    label: "Demo-/Gastmodus bleibt ohne RIS-Schreibzugriff",
    coverage: [E2E_FILE, "src/lib/demoMode.test.ts"],
    markers: [
      { file: E2E_FILE, text: "demo zero RIS/BFF writes" },
      { file: E2E_FILE, text: "guest zero RIS/BFF writes" },
      { file: "src/lib/demoMode.test.ts", text: "demo mode is a tab workspace, not shared identity" },
    ],
  },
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
    console.log(
      `       markers: ${entry.markers
        .map((marker) => `${marker.file} :: ${marker.text}`)
        .join(" | ")}`
    );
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

  // Marker-Prüfung VOR Vitest/E2E: jede R-ID muss mindestens einen konkreten
  // Marker (Datei + Text) besitzen, dessen Datei vom Gate ausgeführt wird und
  // dessen Text in der Datei tatsächlich vorkommt. Datei-Level-Bindung allein
  // genügt nicht.
  const markerErrors = [];
  for (const entry of MANIFEST) {
    if (!Array.isArray(entry.markers) || entry.markers.length === 0) {
      markerErrors.push(`${entry.id}: no markers defined`);
      continue;
    }
    for (const marker of entry.markers) {
      if (
        !marker ||
        typeof marker.file !== "string" ||
        typeof marker.text !== "string" ||
        marker.text.length === 0
      ) {
        markerErrors.push(`${entry.id}: malformed marker ${JSON.stringify(marker)}`);
        continue;
      }
      if (!runnable.has(marker.file)) {
        markerErrors.push(`${entry.id}: marker file is not executed by gate: ${marker.file}`);
        continue;
      }
      const markerPath = resolve(repoRoot, marker.file);
      if (!existsSync(markerPath)) {
        markerErrors.push(`${entry.id}: marker file missing: ${marker.file}`);
        continue;
      }
      let content;
      try {
        content = readFileSync(markerPath, "utf8");
      } catch (error) {
        markerErrors.push(`${entry.id}: cannot read ${marker.file}: ${error.message}`);
        continue;
      }
      if (!content.includes(marker.text)) {
        markerErrors.push(
          `${entry.id}: marker text not found in ${marker.file}: ${JSON.stringify(marker.text)}`
        );
      }
    }
  }
  if (markerErrors.length > 0) {
    console.error(
      `Consent regression gate: marker binding failed:\n${markerErrors
        .map((line) => `  - ${line}`)
        .join("\n")}`
    );
    return 1;
  }
  console.log(
    `Marker binding: ${MANIFEST.reduce((sum, entry) => sum + entry.markers.length, 0)} markers across ${MANIFEST.length} R-IDs verified`
  );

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
