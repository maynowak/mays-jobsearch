// JM-PRIVACY-CONSENT-CENTER-01 — shared, read-only consent history client.
// Reuses the existing BFF routes (`/api/ris/consents`,
// `/api/ris/cv-consents`, `/api/ris/search-profile-consents`) with
// `?action=history`. No new consent purpose and no write operation.

export interface ConsentHistoryEvent {
  eventId?: string;
  event?: string;
  occurredAt?: string;
  status?: string;
  noticeVersion?: string | null;
  [key: string]: unknown;
}

const HISTORY_TIMEOUT_MS = 15_000;

export async function fetchConsentHistory(
  path: string,
  token: string
): Promise<ConsentHistoryEvent[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HISTORY_TIMEOUT_MS);
  try {
    const response = await fetch(`${path}?action=history`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.code ?? "consent_history_failed");
    }
    return Array.isArray(payload?.items) ? (payload.items as ConsentHistoryEvent[]) : [];
  } finally {
    clearTimeout(timer);
  }
}
