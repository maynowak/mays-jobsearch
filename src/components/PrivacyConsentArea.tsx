import { useEffect, useState } from "react";
import { useLang } from "../i18n";
import type { PrivacySectionId } from "../lib/privacyNavigation";
import {
  deriveConsentPurposeStatus,
  type ConsentStatusSignal,
} from "../lib/consentStatus";
import {
  storageConsentBadgeClassName,
  storageConsentBadgeKey,
} from "../lib/storageConsentDisplay";
import { fetchConsentHistory, type ConsentHistoryEvent } from "../lib/consentHistory";
import ConsentStatusLine from "./ConsentStatusLine";

export type PrivacyAreaStatus = "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;

export interface PrivacyConsentAreaModel {
  id: PrivacySectionId;
  titleKey: string;
  purposeKey: string;
  locationKey: string;
  dataKey: string;
  privacyHref: string;
  enabled: boolean;
  loading: boolean;
  error: string | null;
  checked: boolean;
  status: PrivacyAreaStatus;
  grantAllowed: boolean;
  noticeVersion: string | null;
  noticeState: string | null;
  noticeApproved: boolean;
  textVersion: string | null;
  textHash: string | null;
  textState: string | null;
  textApproved: boolean;
  grantedAt: string | null;
  withdrawnAt: string | null;
  externalTextVersion: string | null;
  externalTextSha256: string | null;
  specialCategoriesConsent: boolean;
  /** Optional explicit Art. 9 declaration required before a grant. */
  art9CheckboxKey?: string;
  token: string;
  historyPath: string;
  onGrant?: () => Promise<unknown>;
  onWithdraw?: () => Promise<unknown>;
  onReload?: () => Promise<unknown>;
}

function shortHash(value: string | null): string {
  if (!value) return "—";
  return `${value.slice(0, 12)}…${value.slice(-8)}`;
}

/**
 * JM-PRIVACY-CONSENT-CENTER-01: one consent area in the central privacy
 * settings. It reuses the existing per-purpose BFF clients (grant/withdraw)
 * and the shared status model. Missing capabilities are shown as such; no
 * purpose, text or gate is invented here.
 */
export default function PrivacyConsentArea({ model }: { model: PrivacyConsentAreaModel }) {
  const { t } = useLang();
  const [pending, setPending] = useState<"grant" | "withdraw" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [art9, setArt9] = useState(false);
  const [history, setHistory] = useState<ConsentHistoryEvent[] | null>(null);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyError, setHistoryError] = useState(false);

  useEffect(() => {
    if (model.status === "GRANTED") setArt9(model.specialCategoriesConsent);
    else if (model.status === "WITHDRAWN") setArt9(false);
  }, [model.specialCategoriesConsent, model.status]);

  const status = model.status ?? "NOT_GRANTED";
  const display = {
    liveEnabled: model.enabled,
    loaded: model.checked && !model.loading,
    error: model.error !== null,
    status,
  };
  const signal: ConsentStatusSignal = {
    released: model.enabled,
    loading: model.loading,
    error: model.error !== null,
    checked: model.checked,
    status,
  };
  const purposeStatus = deriveConsentPurposeStatus(signal);

  const run = async (
    kind: "grant" | "withdraw",
    action: (() => Promise<unknown>) | undefined
  ) => {
    if (!action || pending) return;
    setPending(kind);
    setActionError(null);
    try {
      await action();
      await model.onReload?.();
    } catch {
      setActionError(t("privacyCenter.actionError"));
    } finally {
      setPending(null);
    }
  };

  const loadHistory = async () => {
    if (!model.token || historyBusy) return;
    setHistoryBusy(true);
    setHistoryError(false);
    try {
      setHistory(await fetchConsentHistory(model.historyPath, model.token));
    } catch {
      setHistoryError(true);
    } finally {
      setHistoryBusy(false);
    }
  };

  const grantDisabled =
    !model.enabled ||
    model.loading ||
    status === "GRANTED" ||
    model.grantAllowed === false ||
    (model.art9CheckboxKey ? !art9 : false) ||
    !model.onGrant;

  return (
    <section
      id={model.id}
      tabIndex={-1}
      className="privacy-consent-area"
      aria-labelledby={`${model.id}-title`}
    >
      <div className="privacy-consent-area__head">
        <h3 id={`${model.id}-title`}>{t(model.titleKey)}</h3>
        <span className={storageConsentBadgeClassName(display)}>
          {t(storageConsentBadgeKey(display))}
        </span>
      </div>

      <ConsentStatusLine status={purposeStatus} />

      {model.error ? (
        <p className="field-error" role="alert">
          {t("privacyCenter.loadError")}
        </p>
      ) : null}
      {actionError ? (
        <p className="field-error" role="alert">
          {actionError}
        </p>
      ) : null}
      {status !== "GRANTED" && model.enabled && !model.loading && model.grantAllowed === false ? (
        <p className="field-hint" role="note">
          {t("privacyCenter.grantBlocked")}
        </p>
      ) : null}

      <dl className="privacy-consent-area__facts">
        <div>
          <dt>{t("privacyCenter.factPurpose")}</dt>
          <dd>{t(model.purposeKey)}</dd>
        </div>
        <div>
          <dt>{t("privacyCenter.factLocation")}</dt>
          <dd>{t(model.locationKey)}</dd>
        </div>
        <div>
          <dt>{t("privacyCenter.factData")}</dt>
          <dd>{t(model.dataKey)}</dd>
        </div>
      </dl>

      {model.art9CheckboxKey && status !== "GRANTED" ? (
        <label className="privacy-consent-area__art9">
          <input
            type="checkbox"
            checked={art9}
            disabled={model.loading || pending !== null || model.grantAllowed === false}
            onChange={(event) => setArt9(event.target.checked)}
          />
          <span>{t(model.art9CheckboxKey)}</span>
        </label>
      ) : null}

      <div className="privacy-consent-area__actions">
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={grantDisabled || pending !== null}
          aria-busy={pending === "grant" || undefined}
          onClick={() => void run("grant", model.onGrant)}
        >
          {pending === "grant" ? t("privacyCenter.granting") : t("privacyCenter.grant")}
        </button>
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={status !== "GRANTED" || pending !== null || !model.onWithdraw}
          aria-busy={pending === "withdraw" || undefined}
          onClick={() => void run("withdraw", model.onWithdraw)}
        >
          {pending === "withdraw" ? t("privacyCenter.withdrawing") : t("privacyCenter.withdraw")}
        </button>
        <button
          type="button"
          className="btn-ghost consent-action"
          disabled={!model.token || historyBusy}
          aria-busy={historyBusy || undefined}
          onClick={() => void loadHistory()}
        >
          {historyBusy ? t("privacyCenter.historyLoading") : t("privacyCenter.history")}
        </button>
      </div>

      {model.onReload ? (
        <p className="field-hint">
          <button
            type="button"
            className="link-button"
            disabled={model.loading}
            onClick={() => void model.onReload?.()}
          >
            {t("privacyCenter.reload")}
          </button>
        </p>
      ) : null}

      {historyError ? (
        <p className="field-error" role="alert">
          {t("privacyCenter.historyError")}
        </p>
      ) : null}
      {history ? (
        history.length === 0 ? (
          <p className="field-hint">{t("privacyCenter.historyEmpty")}</p>
        ) : (
          <ul className="privacy-consent-area__history" aria-label={t("privacyCenter.historyLabel")}>
            {history.map((event, index) => (
              <li key={String(event.eventId ?? index)}>
                {String(event.event ?? "")}
                {event.status ? ` · ${String(event.status)}` : ""}
                {event.occurredAt ? ` · ${String(event.occurredAt)}` : ""}
              </li>
            ))}
          </ul>
        )
      ) : null}

      <details className="privacy-consent-area__technical">
        <summary>{t("privacyCenter.technical")}</summary>
        <dl>
          <div>
            <dt>{t("privacyCenter.noticeVersion")}</dt>
            <dd>{model.noticeVersion ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.noticeState")}</dt>
            <dd>{model.noticeState ?? "—"}{model.noticeApproved ? ` · ${t("privacyCenter.approved")}` : ""}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.textVersion")}</dt>
            <dd>{model.textVersion ?? model.externalTextVersion ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.textHash")}</dt>
            <dd>{shortHash(model.textHash ?? model.externalTextSha256)}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.textState")}</dt>
            <dd>{model.textState ?? "—"}{model.textApproved ? ` · ${t("privacyCenter.approved")}` : ""}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.grantAllowed")}</dt>
            <dd>{model.grantAllowed ? t("privacyCenter.yes") : t("privacyCenter.no")}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.grantedAt")}</dt>
            <dd>{model.grantedAt ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.withdrawnAt")}</dt>
            <dd>{model.withdrawnAt ?? "—"}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.art9")}</dt>
            <dd>{model.specialCategoriesConsent ? t("privacyCenter.yes") : t("privacyCenter.no")}</dd>
          </div>
        </dl>
      </details>

      <p className="field-hint">
        <a href={model.privacyHref}>{t("privacyCenter.privacyInfo")}</a>
      </p>
    </section>
  );
}
