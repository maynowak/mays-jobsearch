import { useState, useEffect } from "react";
import { useLang } from "../i18n";
import { isDemoMode, setDemoMode } from "../lib/demoMode";

// Alte Landingpage — sichtbar auf "/landingspage2" (App-Route "landing").
// Die PRODUKTIONS-Landingpage auf "/" ist LandingPage2.tsx (siehe dort die
// Historie; TOP-MENU-01).

// JM-DEMO-01: Der Demo-Status ist bewusst vom May-Hilfe-Status getrennt.
// JM-MULTITAB: Demo ist ein Tab-Workspace, kein browserweiter Identitätszustand.

function navigateInApp(href: string) {
  if (window.location.pathname + window.location.search === href) return;
  window.history.pushState({}, "", href);
}

export default function LandingHero() {
  const { t } = useLang();
  const [isDemo, setIsDemo] = useState(isDemoMode);

  useEffect(() => {
    setIsDemo(isDemoMode());
  }, []);

  return (
    <section className="landing-hero">
      <div className="landing-hero-inner">
        <h1>May&rsquo;s Job Matcher</h1>
        <p className="landing-claim">{t("landing.claim")}</p>
        <p className="landing-text">{t("landing.text")}</p>

        {isDemo ? (
          <div className="demo-notice">
            <p>{t("dashboard.demoNote.text")}</p>
            <p>{t("dashboard.demoNote.title")} {t("dashboard.demo")}</p>
          </div>
        ) : (
          <a className="landing-cta" href="/search">
            {t("landing.cta")}
          </a>
        )}

        <button
          className="landing-cta-demo"
          onClick={() => {
            setDemoMode(true);
            setIsDemo(true);
            navigateInApp("/profil");
          }}
          aria-label={t("demo.accessibilityLabel")}
        >
          {t("demo.buttonLabel")}
        </button>
      </div>
    </section>
  );
}
