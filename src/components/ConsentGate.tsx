import { useState } from "react";
import { useLang } from "../i18n";

export interface ConsentGateProps {
  onAccept: () => void;
  provider: string;
  privacyStatus: string;
}

export function ConsentGate({ onAccept, provider, privacyStatus }: ConsentGateProps) {
  const { t } = useLang();
  const [consent, setConsent] = useState(false);

  return (
    <div className="consent-gate">
      <h4 className="consent-gate__title">{t("ats.consent.gate.title")}</h4>
      <p className="consent-gate__description">
        {t("ats.consent.gate.receive")}
      </p>
      <ul className="consent-gate__list">
        <li>• {t("ats.consent.gate.itemRequirements")}</li>
        <li>• {t("ats.consent.gate.itemSkills")}</li>
      </ul>
      <p className="consent-gate__meta">
        {t("ats.consent.gate.providerStatus", { provider, privacyStatus })}
      </p>

      <label className="consent-gate__consent">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.currentTarget.checked)}
          className="consent-gate__checkbox"
        />
        <span className="consent-gate__consent-text">{t("ats.consent.gate.checkbox")}</span>
      </label>

      <button
        onClick={onAccept}
        disabled={!consent}
        className="consent-gate__action"
      >
        {t("ats.consent.gate.continue")}
      </button>
    </div>
  );
}
