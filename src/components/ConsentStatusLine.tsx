import { useLang } from "../i18n";
import {
  consentStatusLabelKey,
  consentStatusTextKey,
  type ConsentPurposeStatus,
} from "../lib/consentStatus";

// JM-CONSENT-MOBILE-UX-01 (Schritt 1): einheitliche, barrierearme Statuszeile
// für Einwilligungsflächen. Zeigt immer Text (Label + Erklärung), nie nur Farbe;
// der Zustand steht zusätzlich in `data-status` für Tests und Diagnose.

interface Props {
  status: ConsentPurposeStatus;
  /**
   * Legacy-Kurzstatus (z. B. "erteilt"), wenn die Fläche diesen bereits
   * anzeigt — dann als neutrale Zusatzinformation ergänzt.
   */
  legacyLabel?: string;
  /** Eigene Flächen nutzen `note`, wenn bereits ein `status`-Bereich existiert. */
  role?: "status" | "note";
  className?: string;
}

const ICONS: Record<ConsentPurposeStatus, string> = {
  checking: "",
  required: "⚠",
  granted: "✓",
  unknown: "?",
  "not-released": "○",
};

export default function ConsentStatusLine({
  status,
  legacyLabel,
  role = "status",
  className,
}: Props) {
  const { t } = useLang();
  return (
    <p
      className={`consent-status-line${className ? ` ${className}` : ""}`}
      data-status={status}
      role={role}
      aria-live="polite"
    >
      <span className="consent-status-line__icon" aria-hidden="true">
        {status === "checking" ? (
          <span className="consent-status-line__spinner" />
        ) : (
          ICONS[status]
        )}
      </span>
      <strong className="consent-status-line__label">{t(consentStatusLabelKey(status))}</strong>
      {legacyLabel ? (
        <span className="consent-status-line__legacy">
          {t("consentStatus.statusPrefix")} {legacyLabel}
        </span>
      ) : null}
      <span className="consent-status-line__text">{t(consentStatusTextKey(status))}</span>
    </p>
  );
}
