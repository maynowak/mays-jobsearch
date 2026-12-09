import { useLang } from "../i18n";
import { appInfo } from "../lib/appInfo";
import type { AppInfo } from "../lib/appInfo";

interface Props {
  info?: Partial<AppInfo>;
}

export default function Footer({ info = {} }: Props) {
  const { t } = useLang();
  const { version, env, commitSha, branch } = { ...appInfo, ...info };

  return (
    <footer className="footer">
      <nav className="footer-links" aria-label={t("footer.productAriaLabel")}>
        <a href="/ki-jobsuche">{t("footer.aiJobSearch")}</a>
        <span aria-hidden="true">·</span>
        <a href="/job-matching">{t("footer.jobMatching")}</a>
        <span aria-hidden="true">·</span>
        <a href="/bewerbungsverwaltung">{t("footer.applications")}</a>
        <span aria-hidden="true">·</span>
        <a href="/lebenslauf-analyse">{t("footer.cvAnalysis")}</a>
        <span aria-hidden="true">·</span>
        <a href="/ats-analyse">{t("footer.atsAnalysis")}</a>
      </nav>
      <nav className="footer-links" aria-label={t("footer.legalAriaLabel")}>
        <a href="/impressum">{t("footer.imprint")}</a>
        <span aria-hidden="true">·</span>
        <a href="/datenschutz">{t("footer.privacy")}</a>
        <span aria-hidden="true">·</span>
        <a href="/datenschutzprinzipien">{t("footer.privacyPrinciples")}</a>
      </nav>
      <p>
        {t("footer.pre")}{" "}
        <a href="https://www.arbeitnow.com" target="_blank" rel="noopener noreferrer">
          Arbeitnow
        </a>
        {" · "}
        <a href="https://www.arbeitsagentur.de" target="_blank" rel="noopener noreferrer">
          Arbeitsagentur
        </a>
        {t("footer.post")}
      </p>
      <p className="footer-version">
        {t("footer.version")} {version} · {env} · {branch} · {commitSha}
      </p>
    </footer>
  );
}
