import React from "react";
import { useEffect, useState } from "react";
import { useLang } from "../i18n";

/**
 * Global Demo-Banner für TOUR-01A.
 * 
 * - Erscheint bei aktivem Demo-Modus auf `/profil` und `/search`.
 * - Erschein NICHT auf `/` (Startseite).
 * - Kompaktes, schwebendes Aurora-Glass-Design, einblenkbar.
 * - Bleibt im Viewport, auch beim Scrollen.
 * - Einklappbar: `[−]` = ausgeklappt, `[+]` = eingeschlagen.
 * - Zustand persistenter Speicherung und bei Reload erhalten.
 * - DE/EN über useLocale()/translations integriert.
 * - Sicherer Exit via window.location.replace("/").
 * - Excludes authentifizierte Benutzer und Startseite.
 */
export function DemoBanner(): React.ReactNode | null {
  const { t, lang } = useLang();

  // Demo-Modus aus lokaler Speicherung lesen
  const demoMode = typeof window !== "undefined" && localStorage.getItem("mj-demo-mode-open") === "true";
  if (!demoMode) return null;

  // Bestimme die Route: Demo erscheint auf /profil ODER /search, NICHT auf /
  const isProfileRoute = typeof window !== "undefined" && window.location.pathname === "/profil";
  const isSearchRoute = typeof window !== "undefined" && window.location.pathname === "/search";
  const isDemoRoute = isProfileRoute || isSearchRoute;

  // Startseite und authentifizierte Users ausschließen
  const isHomeRoute = typeof window !== "undefined" && window.location.pathname === "/";
  const isAuthenticated =
    typeof window !== "undefined" && localStorage.getItem("mj-auth-token") !== null;

  // Demo-Banner nur auf erlaubten Routen und bei anonymem User zeigen
  if (!isDemoRoute || isHomeRoute || isAuthenticated) return null;

  // Einklappzustand persistenter Speicherung
  const [expanded, setExpanded] = useState(true); // true = ausgeklappt

  // Zustand über Reload/Routing hinweg persistente Speicherung
  useEffect(() => {
    localStorage.setItem("tour-01a-banner-expanded", JSON.stringify(expanded));
  }, [expanded]);

  useEffect(() => {
    const saved = localStorage.getItem("tour-01a-banner-expanded");
    if (saved !== null) setExpanded(JSON.parse(saved));
  }, []);

  // Demo-Ausstieg
  const handleExit = () => {
    localStorage.removeItem("mj-demo-mode-open");
    window.location.replace("/");
  };

  // Texte über t()-Funktion holen
  const demoModeKey = expanded ? "tour.01a.banner.expanded" : "tour.01a.banner.collapsed";
  const exitKey = "demo.exitLabel";
  const demoModeText = t(demoModeKey) || "DEMO-MODUS";
  const exitLabel = t(exitKey) || "Exit";

  // Farben: Aurora-Glass
  const bgColor = "rgba(0, 150, 200, 0.95)";
  const glassEffect = "0 4px 20px rgba(0, 0, 0, 0.3), 0 0 10px rgba(0, 150, 200, 0.1)";

  return (
    <div
      className="demo-banner"
      aria-label={exitLabel}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 9999,
        background: bgColor,
        color: "white",
        margin: "0.5rem",
        padding: expanded ? "0.75rem 1rem" : "0.35rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        boxShadow: glassEffect,
        borderRadius: "0.5rem",
      }}
    >
      <span style={{ flex: 1, marginRight: "0.5rem" }}>
        {expanded ? demoModeText : "● DEMO [" + lang[0].toUpperCase() + lang.slice(1) + "]"}
      </span>

      {/* Kollabierbarer Bereich */}
      {expanded ? (
        <div
          style={{
            flex: "0 0 auto",
            marginLeft: "0.5rem",
            cursor: "pointer",
          }}
          onClick={() => setExpanded(!expanded)}
        >
          <span>−</span>
          <span style={{ marginLeft: "0.5rem", color: "rgba(255, 255, 255, 0.7)", fontStyle: "italic" }}>Beispieldaten</span>
        </div>
      ) : (
        <span
          style={{
            flex: "0 0 1.2rem",
            marginLeft: "0.5rem",
            fontSize: "1.2rem",
            cursor: "pointer",
          }}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "−" : "+"}
        </span>
      )}

      {/* Exit-Button */}
      <button
        onClick={handleExit}
        style={{
          background: "none",
          border: "none",
          color: "white",
          fontSize: "1rem",
          cursor: "pointer",
          marginLeft: "0.5rem",
        }}
      >
        ✕
      </button>
    </div>
  );
}