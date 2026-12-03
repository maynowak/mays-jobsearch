// JM-41 / JM-MAINTENANCE-01 — gemeinsamer Test-Helper für E2E-API-Mocks.
//
// Vite liefert echte ES-Module unter /api/_lib/ aus (u. a. htmlText.mjs, das
// src/lib/jobMeta.ts, safeHtml.tsx und jobDescriptionReview.ts statisch
// importieren). Ein /api/**-Mock mit 404-Catch-All fängt diese Module ab,
// der Import-Ketten-Fehler lässt die App leer mounten (kein #root-Inhalt,
// Timeouts auf Tab/Suchfeld/Navbar). Produktive API-Sicherheitsregeln sind
// davon NICHT betroffen — der Helper wirkt ausschließlich im Testkontext.
//
// Verwendung in einem page.route("**/api/**")-Handler als ERSTE Zeile:
//   if (isAppModuleRequest(route.request().url())) return route.continue();
//
// Bewusst ohne async/Promise-Antwort: funktioniert in synchrone und asynchrone
// Handler; `return route.continue()` liefert das Versprechen an Playwright.
export const APP_MODULE_PATH_PREFIX = "/api/_lib/";

export function isAppModuleRequest(requestUrl) {
  try {
    return new URL(requestUrl).pathname.startsWith(APP_MODULE_PATH_PREFIX);
  } catch {
    return false;
  }
}
