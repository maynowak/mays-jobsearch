import { createRoot } from "react-dom/client";
import App from "./App";
import LandingPage2 from "./components/LandingPage2";
import CvBuilderWorkspacePage from "./components/CvBuilderWorkspacePage";
import { LangProvider } from "./i18n";
import { rootComponentFor } from "./rootRoute";
import { AuthProvider } from "react-oidc-context";
import { oidcConfig } from "./lib/oidcConfig";
import { tabSessionStore } from "./lib/tabSession";
import TabSessionSync from "./components/TabSessionSync";
import { applyRouteSeoHead } from "./lib/seoHead";

// LANDINGPAGE-SWAP: "/" rendert LandingPage2 (PRODUKTIONS-Landingpage,
// OHNE App-Logik; Historie siehe LandingPage2.tsx Kopfkommentar), alles
// andere die Job-Matcher-App (alte Landing unter "/landingspage2",
// Matcher unter "/search" [TOP-MENU-01, vorher "/top"], Impressum).
// Entscheidung testbar in rootRoute.ts.
const rootComponent =
  typeof window !== "undefined" ? rootComponentFor(window.location.pathname) : "app";

if (typeof window !== "undefined") {
  applyRouteSeoHead(window.location.pathname);
  window.addEventListener("popstate", () => applyRouteSeoHead(window.location.pathname));
}

createRoot(document.getElementById("root")!).render(
  <LangProvider>
    <AuthProvider
      {...oidcConfig}
      userStore={tabSessionStore}
      onSigninCallback={() => {
        // Keep the authorization code/state out of the address bar after the
        // callback has been consumed. No history entry is added.
        if (typeof window !== "undefined") {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }}
    >
      <TabSessionSync />
      {rootComponent === "landing2" ? (
        <LandingPage2 />
      ) : rootComponent === "cvBuilderWorkspace" ? (
        <CvBuilderWorkspacePage />
      ) : (
        <App />
      )}
    </AuthProvider>
  </LangProvider>
);