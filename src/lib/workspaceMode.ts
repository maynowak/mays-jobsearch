// JM-HR-WORKSPACE-SETTINGS-01 — Arbeitsbereichs-Modus als reine UI-Präferenz.
// CAREER ist der Standard. HR ist ein optionaler, ausschließlich lokaler
// Anzeigemodus pro Browser-Tab (in-memory). Die Auswahl ist niemals eine
// Anmeldung, Rolle, Berechtigung oder Mandantenzuordnung und wird an keiner
// Stelle gespeichert: kein localStorage, kein sessionStorage, kein Cookie,
// kein Datenbank- und kein Remote-Schlüssel. Es gibt keine API-, RIS-,
// AWS-, Cognito-, Redis-, Consent- oder MOCEF-Wirkung.

export type WorkspaceMode = 'CAREER' | 'HR';

/**
 * Nur der exakte String "HR" wählt den HR-Modus. Alles andere (undefined,
 * null, falsche Schreibweisen, fremde Typen) fällt sicher auf "CAREER" zurück.
 * Der Parameter ist optional, damit ein fehlender Wert ebenfalls sicher auf
 * den Standard zurückfällt.
 */
export function normalizeWorkspaceMode(value?: unknown): WorkspaceMode {
  return value === 'HR' ? 'HR' : 'CAREER';
}
