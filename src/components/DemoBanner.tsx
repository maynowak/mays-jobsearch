import { useState, useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";
import { useLang } from "../i18n";

/**
 * Globaler Demo-Hinweis für TOUR-01A.
 *
 * - Erscheint bei aktivem Demo-Modus auf `/profil` und `/search`.
 * - Erscheint NICHT auf `/` (Startseite) und NICHT für angemeldete Konten.
 * - JM-MOBILE-RESPONSIVE-01/JM-30: Authentifizierung über die echte Session
 *   (react-oidc-context). Der bisher geprüfte localStorage-Schlüssel
 *   `mj-auth-token` existiert nicht mehr — dadurch wurde das Banner auch für
 *   angemeldete Konten angezeigt (reproduzierter Befund).
 * - JM-MOBILE-RESPONSIVE-01/JM-30: kein fixiertes Overlay mehr über dem
 *   Header (zuvor `position: fixed; top: 0; z-index: 9999` — der fixierte
 *   Zustand verdeckte Header-Bedienelemente und fing Klicks ab, weil
 *   `main` mit `isolation: isolate` einen eigenen Stacking-Context bildet).
 *   Der Hinweis liegt jetzt im Fluss NACH dem Header und pinnt darunter
 *   (sticky, siehe `.demo-banner` in styles.css).
 * - Kompaktes Glass-Design, einblend-/ausklappbar; Zustand persistiert und
 *   überlebt Reload. DE/EN über useLang()/translations.
 * - Sicherer Exit via window.location.replace("/").
 */
export function DemoBanner() {
  // ⚡ Alle React-Hooks DIESE Reihenfolge vor allen Returns (Rules of Hooks)
  const { t } = useLang();

  // Echte Anmelde-Sitzung (react-oidc-context) — nicht toter localStorage-Key.
  const auth = useAuth();
  const isAuthenticated = auth?.isAuthenticated ?? false;

  // Demo-Modus aus lokaler Speicherung lesen (vor alle Returns)
  const demoMode = typeof window !== "undefined" && window.localStorage.getItem("mj-demo-mode-open") === "true";

  // Bestimme die Route: Demo erscheint auf /profil ODER /search, NICHT auf /
  const isProfileRoute = typeof window !== "undefined" && window.location.pathname === "/profil";
  const isSearchRoute = typeof window !== "undefined" && window.location.pathname === "/search";
  const isDemoRoute = isProfileRoute || isSearchRoute;

  // Startseite ausschließen
  const isHomeRoute = typeof window !== "undefined" && window.location.pathname === "/";

  // State für Einklappzustand (lazy Initialisierung aus localStorage)
  // Hooks stehen vor allen Returns – React Rules of Hooks konform
  const [expanded, setExpanded] = useState(() => {
    try {
      const saved = localStorage.getItem("tour-01a-banner-expanded");
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (typeof parsed === "boolean") return parsed;
      }
    } catch {
      /* invalid localStorage value - fall back to default */
    }
    return true; // default: expanded
  });

  // Zustands-speicherung und Reload-Erhalt
  useEffect(() => {
    try {
      localStorage.setItem("tour-01a-banner-expanded", JSON.stringify(expanded));
    } catch {
      /* noop */
    }
  }, [expanded]);

  // JM-MOBILE-RESPONSIVE-01/JM-24: Höhe des gepinnten Hinweises als
  // --demo-banner-height — die globale Sprungmarken-Regel addiert sie,
  // damit Ankersprünge weder unter dem Header noch unter dem Hinweis landen.
  const bannerRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = bannerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const apply = () =>
      root.style.setProperty("--demo-banner-height", `${Math.round(el.getBoundingClientRect().height)}px`);
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.setProperty("--demo-banner-height", "0px");
    };
  }, []);

  // Early Returns auf Top-Ebene – alle Hooks davor garantiert ausgeführt
  if (!demoMode) return null;
  if (!isDemoRoute || isHomeRoute || isAuthenticated) return null;

  // Demo-Ausstieg
  const handleExit = () => {
    window.localStorage.removeItem("mj-demo-mode-open");
    window.location.replace("/");
  };

  // Texte aus messages holen
  const demoModeKey = expanded ? "tour.01a.banner.expanded" : "tour.01a.banner.collapsed";
  const demoModeText = t(demoModeKey);
  // Eigene, eindeutige Bezeichnung: der Dashboard-Exit heißt bereits
  // "Demo beenden" und muss per Rolle/Name eindeutig adressierbar bleiben.
  const exitLabel = t("tour.01a.banner.exit");
  const toggleLabel = t(expanded ? "tour.01a.banner.collapse" : "tour.01a.banner.expand");
  const regionLabel = t("tour.01a.banner.collapsed");

  return (
    <div ref={bannerRef} className="demo-banner" role="region" aria-label={regionLabel}>
      <span className="demo-banner__text">{expanded ? demoModeText : "● DEMO [+]"}</span>

      {/* Kollabierbarer Bereich als Button */}
      <button
        type="button"
        className="demo-banner__btn"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-label={toggleLabel}
      >
        {expanded ? "−" : "+"}
      </button>

      {/* Eigenständiger Demo-Exit-Button */}
      <button
        type="button"
        className="demo-banner__btn demo-banner__btn--exit"
        onClick={handleExit}
        aria-label={exitLabel}
      >
        ✕
      </button>
    </div>
  );
}
