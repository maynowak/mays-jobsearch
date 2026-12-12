# AUDIT REDACTION 01 — Klassifikation und Redaktion von Infrastruktur-Identifikatoren

Stand: 2026-12-11 · Branch: `release/audit-reporting-01` · Auftrag: `MAYS-AUDIT-REPORTING-RELEASE-01B`, Abschnitt B

Dieses Dokument beschreibt, **welche Kategorien** von Angaben in `docs/AI_AUDITLOG.md` ersetzt
wurden, **wie oft**, und **was bewusst erhalten** blieb. Es enthält selbst **keine** der ersetzten
Werte.

## 1. Grundsatz

Ersetzt wurden ausschließlich Identifikatoren, die eine konkrete Infrastrukturressource oder
Person adressierbar machen. **Nicht** verändert wurden Aussagen, Ergebnisse, Befunde,
Zeitangaben, Commit-Hashes, Dateipfade im Repository, Fehlermeldungen und Evidenzbezüge.
Die Redaktion ist eine Ersetzung von Bezeichnern, keine Umschreibung von Geschichte.

## 2. Ersetzte Kategorien

Platzhalter wurden so gewählt, dass die **Unterscheidung** zwischen zwei Ressourcen derselben
Kategorie erhalten bleibt (`<POOL-A>` ≠ `<POOL-B>`), ohne den Wert preiszugeben.

| Kategorie | Platzhalter | Treffer | Begründung |
|---|---|---:|---|
| Cognito User Pool (Jobsearch) | `<POOL-A>` | 11 | adressierbare Auth-Ressource |
| Cognito User Pool (RIS-Kernel) | `<POOL-B>` | 5 | fremdoperierter Dienst, Boundary |
| Cognito App Client (Jobsearch) | `<CLIENT-A>` | 9 | adressierbarer OAuth-Client |
| Cognito App Client (RIS-Kernel) | `<CLIENT-B>` | 4 | fremdoperierter Dienst, Boundary |
| AWS Account-ID | `<ACCOUNT-ID>` | 4 | Konto-Identifikator |
| IAM-Benutzer | `<IAM-USER>` | 2 | Konto-Identifikator |
| AWS-CLI-Profilname | `<AWS-PROFILE>` | 1 | lokale Konto-Zuordnung |
| RIS-Edge-Kennung | `<EDGE-ID>` | 4 | Infrastruktur-Topologie |
| Cognito-Testbenutzer-`sub` | `<TEST-USER-SUB>` | 2 | personenbeziehbare Kennung |
| RIS-Tenant-Name | `<RIS-TENANT>` | 2 | interne Mandantenbezeichnung |
| Absoluter Nutzerpfad | `$HOME` | 1 (Report 28-03) | lokaler Pfad, kein Release-Inhalt |

**Zweite Runde (2026-12-11, nach dem Abschlussreview).** Die erste Runde hatte sechs Kategorien
übersehen; sie wurden nachträglich ersetzt:

| Kategorie | Platzhalter | Treffer | Befund |
|---|---|---:|---|
| Zweites AWS-Konto | `<ACCOUNT-ID-B>` | 1 | rohe 12-stellige Konto-ID |
| Dritter Cognito-Pool | `<POOL-C>` | 1 | Pool-Suffix |
| Dritter Cognito-Client | `<CLIENT-C>` | 1 | Client-Fragment |
| Cognito-Domain-Präfix | `<COGNITO-DOMAIN-PREFIX>` | 2 | Hosting-Domain |
| Edge-Name in Klartext | `<EDGE-NAME>` | 4 | hob die Platzhalterwirkung auf |
| Zweite Edge-Kennung | `<EDGE-ID-B>` | 2 | Infrastruktur-Topologie |

Ersetzungen wurden auch in **verkürzten Schreibweisen** vorgenommen (Pool-, Client-, Edge- und
UUID-Präfixe), da eine Teilkennung dieselbe Ressource identifiziert. Die konkreten Präfixe
werden hier nicht zitiert; die Zuordnung liegt ausschließlich in der gesicherten
Pre-Redaction-Evidenz außerhalb des Repositories.
Nachkontrolle: **0 Treffer** für alle ersetzten Muster über alle vom Release geänderten Dateien
(Stand 2026-12-12, nach Entfernung der letzten fragmentarischen Beispiele aus diesem Report).
Die erste Runde war unvollständig — sie hatte eine zweite AWS-Konto-ID als Zeitstempel
fehlklassifiziert und zwei weitere Auth-Ressourcen übersehen.

## 3. Bewusst erhaltene Angaben

| Angabe | Entscheidung | Begründung |
|---|---|---|
| Öffentliche Produktdomains (`mays-job-matcher.app`, `www.…`, `auth.…`) | erhalten | öffentlich, dient der Evidenz |
| Vercel-Team-Slug in Preview-URLs | erhalten | Bestandteil öffentlicher Deployment-URLs und der Evidenz; Ersetzung würde Nachvollziehbarkeit zerstören |
| Umgebungsname `ris-dev` | erhalten | Deployment-Stufe, kein Identifikator (vergleichbar mit „production") |
| Synthetische Anwendungs-/Job-IDs aus Tests | erhalten | synthetische Testdaten, kein Personenbezug |
| SARIF-Upload-IDs (CodeQL) | erhalten | Analyse-Artefakt, kein Infrastrukturzugang |
| Terraform-State-Lineage | erhalten | ohne State nicht verwertbar; für die Befundnachvollziehbarkeit erforderlich |
| Commit-Hashes, Zeitstempel, Dateipfade im Repository | erhalten | Evidenz |

## 4. Keine Secrets

Ein gezielter Scan der vom Release geänderten Dateien nach Zugangsdaten — AWS-Access-Key-IDs,
OpenAI-/GitHub-Token-Präfixe, JWTs, Datenbank-URLs mit Credentials sowie
`password=`/`secret=`/`api_key=<lang>` — ergab **0 Treffer**. Es wurden keine Zugangsdaten
gefunden und daher keine entfernt.

## 5. Bereits historisch veröffentlichte Informationen

Die ersetzten Werte stehen unverändert in der **Git-Historie** dieses Repositories. Es wurde
**keine History-Umschreibung** vorgenommen (Auftrag: keine History-Umschreibung). Für einen
Klon vor diesem Commit bleiben sie daher sichtbar.

Weiterhin enthalten **nicht vom Release geänderte** Dateien dieselben Kategorien. Sie liegen
außerhalb des Release-Scopes und wurden **nicht** angefasst; eine Redaktion dort ist eine
separate, ausdrücklich zu beauftragende Maßnahme:

- `docs/BRANDING.md` (Cognito-Pool/Client, Domain)
- `docs/reports/JM-RIS-INTEGRATION-GAP-CLOSURE-01.md`, `docs/reports/RIS-JOBSEARCH-DEV-CONNECT-01.md`
  (vollständiger Testbenutzer-`sub`)
- `docs/reports/RIS-ACCOUNT-ERASURE-SEARCH-PROFILES-03-REPORT.md`,
  `docs/reports/JM-RIS-CV-STORAGE-CONSENT-V1-APPROVAL-PACKET.md`,
  `docs/reports/04-01-OAUTH-CALLBACK-FIX-01-EXECUTION_LOG.md` sowie weitere Reports

Diese Liste ist eine Stichprobe aus dem Abschlussreview, keine vollständige Inventur.

## 6. Nicht geändert

- Keine Änderung an Aussagen, Ergebnissen, Statusangaben oder Evidenzketten.
- Keine erfundene Evidenz.
- Keine Änderung an `docs/AI_AUDITINDEX.md` (die Indizierung ist namensbasiert und von der
  Redaktion nicht betroffen).
- Keine neue Infrastruktur, kein Zugriff auf Fremdsysteme.

## 7. Finalisierung 2026-12-12 (Release-Diff)

- Die letzten fragmentarischen Beispielkennungen wurden aus diesem Report entfernt; der Report
  enthält jetzt keine verkürzten Originalwerte mehr.
- Der Release-Diff wurde erneut auf die bekannten Identifikatorklassen geprüft: keine
  verbleibenden Treffer in den vom Release geänderten Dateien.
- `docs/AI_AUDITLOG.md` enthält die ersetzten Identifikatorklassen nicht mehr; die
  Konsolidierung bewahrt Aussagen, Ergebnisse, Zeitangaben, Commit-Hashes und Evidenzbezüge.
- Sicherung: `~/backups/audit-evidence/AI_AUDITLOG-pre-merge-2026-12-11.md`, Modus `0400`,
  SHA-256 `fdfb3f42f654aba5d2b4e6b2fefb398eb646ad8e897d9249e0bcaac616339de8`. Die Sicherung
  bleibt außerhalb des Repositories und wird nicht in Reports oder Prompts übernommen.
- **Sensitivitätsklassifikation:** Infrastruktur-/Auth-Identifikatoren, keine bestätigten
  Zugangsdaten. Daher keine Credential-Rotation ausgelöst. Falls der Owner einzelne Werte
  nachträglich als Zugangsdaten einstuft, gilt `ROTATION_REQUIRED` und eine separate Freigabe.
- Die Redaktion im aktuellen Baum ist **keine** vollständige Entfernung aus der Git-Historie;
  es wurde keine History-Umschreibung vorgenommen.
- Nicht vom Release geänderte Dateien bleiben außerhalb dieses Scopes; ihre Redaktion ist eine
  separate, ausdrücklich zu beauftragende Maßnahme.
