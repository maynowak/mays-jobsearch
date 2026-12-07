import { useLang } from "../i18n";
import type { PrivacySectionId } from "../lib/privacyNavigation";
import {
  profileStatusStateLabelKey,
  profileStatusTextKey,
  type ProfileStatusRow,
  type ProfileStatusRowId,
  type ProfileStatusState,
} from "../lib/profileStatus";
import Button from "./ui/Button";
import Card from "./ui/Card";

// JM-PROFILE-LOADING-UX-01: kompakte Statusübersicht im oberen Profilbereich.
// Jede Zeile wird aus den tatsächlichen technischen Signalen abgeleitet
// (siehe src/lib/profileStatus.ts), zeigt Symbol, Status-Label und eine kurze
// Erklärung — Statusfarben immer zusammen mit Text, nie nur als Farbe.

interface Props {
  rows: ProfileStatusRow[];
  /** Gezieltes erneutes Laden betroffener Abfragen. */
  onRetry?: (row: ProfileStatusRowId) => void;
  /** Direkte Navigation zum passenden Datenschutz-Abschnitt. */
  onOpenSettings?: (section?: PrivacySectionId) => void;
  className?: string;
}

const STATE_ICONS: Record<ProfileStatusState, string> = {
  "not-loaded": "·",
  loading: "", // eigenes Spinner-Element
  loaded: "✓",
  "consent-required": "⚠",
  "consent-granted": "✓",
  "not-available": "○",
  unavailable: "?",
  error: "!",
};

function summarize(rows: ProfileStatusRow[]): { loaded: number; loading: number; attention: number } {
  let loaded = 0;
  let loading = 0;
  let attention = 0;
  for (const row of rows) {
    if (row.state === "loaded" || row.state === "consent-granted") loaded += 1;
    else if (row.state === "loading" || row.state === "not-loaded") loading += 1;
    else attention += 1;
  }
  return { loaded, loading, attention };
}

export default function ProfileStatusOverview({ rows, onRetry, onOpenSettings, className }: Props) {
  const { t } = useLang();
  const summary = summarize(rows);

  return (
    <Card
      className={`profile-status-overview${className ? ` ${className}` : ""}`}
      role="region"
      aria-labelledby="profile-status-title"
      data-testid="profile-status-overview"
    >
      <div className="dashboard-v2__card-heading">
        <h2 id="profile-status-title">{t("profileStatus.title")}</h2>
      </div>
      {/* Änderungen werden assistiven Technologien höflich gemeldet
          (aria-live statt extra role, damit die Ladeansicht weiterhin genau
          einen role=status-Statusbereich besitzt). */}
      <p className="visually-hidden" aria-live="polite" aria-atomic="true">
        {t("profileStatus.srSummary", {
          loaded: String(summary.loaded),
          loading: String(summary.loading),
          attention: String(summary.attention),
        })}
      </p>
      <ul className="profile-status-overview__list">
        {rows.map((row) => (
          <li
            key={row.id}
            className="profile-status-overview__row"
            data-row={row.id}
            data-state={row.state}
          >
            <span className="profile-status-overview__icon" aria-hidden="true">
              {row.state === "loading" ? (
                <span className="profile-status-overview__spinner" />
              ) : (
                STATE_ICONS[row.state]
              )}
            </span>
            <div className="profile-status-overview__copy">
              <p className="profile-status-overview__area">{t(`profileStatus.row.${row.id}`)}</p>
              <p className="profile-status-overview__label">{t(profileStatusStateLabelKey(row))}</p>
              <p className="profile-status-overview__text">{t(profileStatusTextKey(row))}</p>
            </div>
            {row.retryable && onRetry ? (
              <div className="profile-status-overview__actions">
                <Button
                  variant="ghost"
                  className="profile-status-overview__action"
                  onClick={() => onRetry(row.id)}
                >
                  {t("profileStatus.retry")}
                </Button>
              </div>
            ) : null}
            {row.actionable && onOpenSettings ? (
              <div className="profile-status-overview__actions">
                <Button
                  variant="ghost"
                  className="profile-status-overview__action"
                  onClick={() => onOpenSettings(row.privacySection)}
                >
                  {t("profileStatus.openSettings")}
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </Card>
  );
}
