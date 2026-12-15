# D4/D5/D6 Application Handoff — Read-only Discovery (persistiert vom Commander)

Basis `504dea79` (Basis 12bd42bb) · Lead-Agent: explorer (read-only, Step-Limit erreicht).

## Kernbefund
Die Fundamente existieren bereits: Application-Domain (`ApplicationRepository`, Session- und Remote-Repository), RIS-BFF (`/api/ris/applications`, Consent-Gate, Allowlist), LetterAdoption (`App.handleAdoptLetterAsApplication`) und `applicationNavigation`. Keine zweite Bewerbungsverwaltung, keine neue Persistenz.

## Wiederverwendung
- **Repository:** `findByJob(jobId)`, `create`, `update`, `transitionStatus`, `adoptCoverLetter`, `addCoverLetterVersion` (Session vollständig; Remote nur create/update/status/list/get/delete/export).
- **Statusregeln:** `draft → submitted` nur mit `confirmed: true`; `applicationDomain.ts:146-171,193-208`; Session-Repo erzwingt das (`sessionApplications.ts:342-379`).
- **Duplikatschutz:** `findByJob(job.slug)` + `idempotency_conflict` im Session-Repo (`sessionRepository.ts:166-171`); kein URL-/Provider-Duplikatschlüssel vorhanden.
- **Adoption:** `App.tsx:1710-1803`; Status bleibt `draft`; alte Versionen bleiben erhalten.
- **Navigation:** `applicationNavigation` + `/profil?tab=applications` (`App.tsx:5194-5209`).
- **Statusanzeige:** `.applications-status-pill`-Stile existieren (`styles.css:10388-10408`).

## Blocker / Lücken (Discovery)
1. **Kein Beschreibungsfeld in `ApplicationV1`** (strenge Schema-Prüfung) → „beste verfügbare Beschreibung" ist dauerhaft nicht speicherbar ohne Contract-Änderung. Für den Anschreiben-Fluss über In-Memory-Jobkontext nutzbar.
2. **Remote-Bridge blockiert bestehende-Anschreiben-Zuordnung:** `adoptCoverLetter`/`addCoverLetterVersion`/`addHistory` werfen `not_supported` (`remoteSessionRepository.ts:188-204`, `risRemoteRepository.ts:337-343`) — obwohl der BFF `action=cover-letter` kennt (`applicationsHandler.mjs:232-237`).
3. **RIS-Mapping-Grenzen:** genau eine `source`, genau eine `location` (außer manuell); Builder-CV wird abgelehnt (`api/_lib/ris/map.mjs:25-40,64-81,112-119`).
4. **Kein server-seitiger Duplikat-Check im BFF gefunden**; RIS-Verhalten am selben `jobId` ungeprüft (UNKNOWN).
5. **`sessionApplications` im App-State ist leer, wenn nur `/search` gemountet ist** — D6 muss über das Repository lesen, nicht über den State.
6. **Consent-Umfang:** Remote-Writes benötigen `GRANTED application-storage` (Server-prüfung, `applicationsHandler.mjs:113-135`); Session-only erlaubt lokale Drafts ohne RIS-Consent. Offene Produktfrage.
7. **Terminalstatus-Duplikat** (rejected/withdrawn) blockiert heute jeden neuen Create per `jobId`.

## Plan (reuse-first)
- **D4:** gated auf `isAuth`; `ApplicationJobReferenceV1` direkt aus dem Job (nicht `NewApplicationForm` — das erfindet `manual:<uuid>`); explizite Bestätigung + Datum; `findByJob` vor Create; `create` mit Idempotenzschlüssel `apply:<jobId>`; optional `transitionStatus(submitted, confirmed:true)`; bei Konflikt bestehende öffnen; kein optimistischer Erfolg.
- **D5:** bestehende LetterModal-/Adopt-Routine nutzen; Status nie ändern; Zuweisung nur bei exakter `jobId`; bei fehlender Zuordnung ausdrücklich bestätigter Draft.
- **D6:** Repository-gestützte Status-Map (ein `list()`/`findByJob`), Badge + Öffnen in MatchCard/RemainingCard/Results; nur nach bestätigtem Save aktualisieren; Fehler-/Version-Konflikt-Pfade aus ApplicationsSection übernehmen.

## Vorgeschlagene JOB_APPLICATION_HANDOFF_CONTRACT-Invarianten (12)
u. a.: nur bestehender Store; nur explizite Nutzeraktion; Status-Wahrheit (draft/submitted); Identitätsbindung/Server-Autorisierung; Consent fail-closed; Duplikatschutz per jobId; Job-Referenz-Integrität ohne erfundene IDs; Zuordnung nur bei exakter jobId; keine optimistischen Erfolge; Remote nur mit unterstützten Feldern; keine personenbezogenen Logs; Status nach Speicherung konsistent.
