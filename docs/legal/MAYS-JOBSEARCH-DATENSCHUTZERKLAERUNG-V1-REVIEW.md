# MAYS-JOBSEARCH-DATENSCHUTZERKLAERUNG-V1-REVIEW

**Status:** DRAFT — NOT APPROVED — NOT FOR PUBLICATION
**Review version:** `2026-11-07-review-1`
**Supersedes (proposed):** public notice dated 2026-10-10
**Legal approval:** NONE

> Dies ist eine redaktionelle Release-Vorbereitung, keine Rechtsprüfung und
> keine Veröffentlichung. Die öffentliche Fassung unter `/datenschutz` bleibt
> unverändert, bis die hier markierten Entscheidungen freigegeben sind. Der
> Text enthält absichtlich interne Freigabemarkierungen und darf so nicht
> veröffentlicht werden.

## 1. Verantwortliche Stelle

Maymilly Nowak
Pestalozzistraße 16b
64720 Michelstadt
Deutschland
E-Mail: info@mays-job-matcher.app
Website: https://www.mays-job-matcher.app

Die Rollenverteilung zwischen May’s Job Matcher und Mays-RIS für die
einzelnen Verarbeitungen ist zu bestätigen: `LEGAL_DECISION_REQUIRED`.

## 2. Geltungsbereich und Entwicklungsstand

May’s Job Matcher ist eine eigenständige Anwendung. Sie nutzt für Anmeldung,
Profilverwaltung, Consent-Persistenz und optional die ApplicationV1-Speicherung
Dienste der Plattform Mays Recruiting Intelligence System (Mays-RIS). Nicht
jede RIS-Funktion ist automatisch Teil des Job-Matcher-Angebots.

Die Anwendung befindet sich im aktiven Entwicklungs- und Testbetrieb.
Funktionen können sich ändern. Neue Verarbeitungen werden vor ihrer
produktiven Freigabe gesondert beschrieben.

## 3. Aufruf der Website und technischer Betrieb

Beim Aufruf der Website können technisch erforderliche Daten verarbeitet
werden, insbesondere IP-Adresse, Zeitpunkt, angeforderte Ressource,
Browser-/Geräteinformationen sowie Fehler- und Sicherheitsdaten. Dies dient
der Auslieferung, Fehlerbehebung und Missbrauchsabwehr.

Hosting: Vercel. Konkrete Log-Aufbewahrung, Unterauftragsverarbeiter und
Drittlandgarantien sind anhand der produktiven Konfiguration zu bestätigen:
`PROVIDER_CONFIRMATION_REQUIRED`.

Rechtsgrundlage-Kandidat: Art. 6 Abs. 1 Buchst. f DSGVO für den sicheren
Betrieb; für einzelne Logs kann eine andere Grundlage einschlägig sein:
`LEGAL_DECISION_REQUIRED`.

## 4. Anmeldung und Benutzerkonto

Die Anmeldung erfolgt über Amazon Cognito im Kontext des Jobsearch-Pools. Für
Registrierung, Anmeldung und Profilverwaltung können E-Mail-Adresse, technische
Benutzerkennung, Authentifizierungsmerkmale und Profildaten verarbeitet werden.
Passwörter werden im Cognito-Anmeldeverfahren verarbeitet und nicht als
Klartext im Job-Matcher-Frontend gespeichert.

Die Profilpersistenz liegt im RIS-Verantwortungsbereich. Welche Profildaten
gespeichert werden, wie lange und auf welcher Grundlage, ist mit RIS zu
bestätigen: `RIS_EVIDENCE_REQUIRED`.

Rechtsgrundlage-Kandidat für die Bereitstellung des Kontos: Art. 6 Abs. 1
Buchst. b DSGVO. Die endgültige Zuordnung ist zu prüfen:
`LEGAL_DECISION_REQUIRED`.

## 5. Stellensuche und externe Quellen

Bei der Stellensuche können Suchbegriffe, Berufsbezeichnungen, Orte und Filter
verarbeitet werden. Stelleninformationen können aus externen Quellen stammen.
Welche Quellen produktiv aktiv sind, richtet sich nach der Konfiguration.

Beim Folgen eines externen Links gelten die Datenschutzinformationen des
jeweiligen Anbieters. Eine pauschale Aussage über alle externen Quellen wird
nicht getroffen.

## 6. KI-Funktionen

Für KI-gestützte Funktionen können erforderliche Inhalte an technische
Vermittlungsdienste und externe KI-Anbieter übermittelt werden. Im Projekt sind
OpenRouter und Eden AI dokumentiert. Welche Anbieter, Modelle, Konten und
Vertragsbedingungen produktiv gelten, ist vor Veröffentlichung zu bestätigen:
`PROVIDER_CONFIRMATION_REQUIRED`.

Es wird nicht behauptet, dass alle Inhalte vollständig anonymisiert werden.
Maskierung und Datenminimierung sind Schutzmaßnahmen, keine Garantie.
Aussagen zu Modelltraining, Speicherung, Aufbewahrung und Drittlandtransfers
sind erst nach Prüfung der konkreten Anbieter- und Kontoeinstellungen möglich:
`LEGAL_DECISION_REQUIRED`.

KI-Ausgaben sind unterstützend und keine verbindliche Einstellungsentscheidung.

## 7. Lebensläufe und CV-Funktionen

Bereitgestellte CV-Dokumente können im Browser ausgelesen und für die gewählte
Funktion verarbeitet werden. Je nach Funktion können extrahierte Textinhalte
an den Jobsearch-BFF und gegebenenfalls an externe KI-Dienste übermittelt
werden. Eine Verarbeitung ausschließlich auf dem Endgerät wird nicht zugesagt.

Die PDF-Datei wird nach der aktuellen Implementierung nicht als PDF an den
Server hochgeladen; das bedeutet nicht, dass extrahierter Text das Endgerät
nicht verlässt.

Lebensläufe können besondere Kategorien personenbezogener Daten nach Art. 9
DSGVO enthalten. Nicht erforderliche sensible Angaben sollten entfernt werden.
Eine gesonderte Art.-9-Bewertung ist erforderlich:
`ART9_REVIEW_REQUIRED`.

Eine dauerhafte CV-Speicherung ist nicht Teil der Application-Storage-
Einwilligung. `cv_storage` bleibt ein separater, derzeit nicht für Grants
freigegebener Zweck.

## 8. Optionale dauerhafte Bewerbungsspeicherung

Bewerbungen können zunächst sitzungsbezogen im Browser geführt werden. Optional
kann eine dauerhafte Speicherung über RIS ApplicationV1 erfolgen. Dafür ist
eine separate, ausdrückliche Einwilligung erforderlich; sie ist nicht
vorausgewählt und keine Voraussetzung für die Stellensuche.

Gespeichert werden können insbesondere Stellenreferenz, Status und Verlauf,
Kontaktdaten, Notizen, Gehaltsangaben, Wiedervorlagen, Anschreibenversionen,
eine CV-Referenz sowie technische Zeitstempel. PDF-Bytes und CV-Rohdaten sind
nach der aktuellen ApplicationV1-Kontraktbeschreibung nicht Bestandteil der
Bewerbungsspeicherung.

Der aktuelle Notice-Kandidat `application-storage / 1.0` hat den Zustand
`DRAFT`. Neue Grants sind gesperrt, bis eine freigegebene Version vorliegt.
Die Details stehen in der separaten
`MAYS-JOBSEARCH-APPLICATION-STORAGE-CONSENT-V1-REVIEW.md`.

## 9. Consent-Status, Grant, Widerruf und Historie

Die Anwendung kann den bei RIS gespeicherten Consent-Status und die Historie
anzeigen. Eine Zustimmung wird nur nach ausdrücklicher Benutzerentscheidung und
nur bei freigegebener Notice-Version an RIS übermittelt. Der Browser kann keine
eigene Notice-Version vorgeben.

Der Widerruf ist jederzeit möglich und wirkt für die Zukunft. Er ist nicht
automatisch mit der Löschung bereits gespeicherter Daten gleichzusetzen.
Löschung, Export und Aufbewahrung sind getrennt zu behandeln.

## 10. Bewerbungskennzahlen (Metrics)

Die Metrics-API kann aggregierte Kennzahlen zu eigenen Bewerbungen liefern.
Nach der dokumentierten technischen Eigenschaft werden keine CV-Rohinhalte und
keine Credentials ausgeliefert; die Antwort ist nicht cachebar. Benutzer- und
Tenant-Isolation sowie die tatsächlich ausgelieferten Felder sind zu
verifizieren: `RG09_TECHNICAL_VERIFICATION_REQUIRED`.

Rechtsgrundlage, Erforderlichkeit und Informationspflichten sind gesondert zu
bewerten: `LEGAL_DECISION_REQUIRED`. Metrics sind nicht automatisch durch die
Application-Storage-Einwilligung abgedeckt.

## 11. Empfänger und Dienstleister

Je nach Funktion können Daten an folgende Kategorien von Empfängern gelangen:

- Vercel (Hosting/CDN),
- AWS/Cognito/DynamoDB/S3 im RIS-Kontext,
- Mays-RIS (Profil-, Consent- und ApplicationV1-Dienste),
- OpenRouter/Eden AI für KI-Funktionen,
- externe Stellenquellen bzw. deren APIs,
- Upstash/Resend, sofern Alerts produktiv aktiviert sind.

Die konkrete Empfängerliste, Auftragsverarbeitungsverträge und
Drittlandgarantien sind vor Veröffentlichung zu bestätigen:
`PROVIDER_CONFIRMATION_REQUIRED`.

## 12. Drittlandübermittlungen

Bei Übermittlungen außerhalb des EWR sind die Anforderungen der Art. 44 ff.
DSGVO zu prüfen. Ob ein Angemessenheitsbeschluss, eine gültige
Data-Privacy-Framework-Zertifizierung oder Standardvertragsklauseln greifen,
ist für jeden tatsächlich eingesetzten Empfänger gesondert zu prüfen.

Es wird nicht behauptet, dass alle Daten ausschließlich in Deutschland
verbleiben: `LEGAL_DECISION_REQUIRED`.

## 13. Aufbewahrung

Die Aufbewahrung richtet sich nach dem jeweiligen Zweck und der konkreten
Verarbeitung. Für ApplicationV1, Consent-Status, Consent-Historie,
CV-Referenzen, Suchprofile, Logs, Backups und Metrics sind die Fristen in der
gemeinsamen Retention-Matrix zu dokumentieren:
`RETENTION_DECISION_REQUIRED`.

Eine pauschale Frist wird nicht erfunden. Eine erfolgreiche API-Löschung wird
nicht als Nachweis für die sofortige Löschung aller S3-Versionen, Backups oder
Point-in-Time-Recovery-Kopien behandelt.

## 14. Löschung und Backups

Vorgesehene Löschwege sind die Anwendung, autorisierte Backend-Funktionen und
der Betreiberweg. Der bestätigte Löschumfang ist gesondert nachzuweisen:
`ERASURE_EVIDENCE_REQUIRED`.

Backups, replizierte Speicher und PITR können eine sofortige vollständige
Löschung technisch verzögern. Gesetzliche Aufbewahrungspflichten und
technische Restfristen bleiben vorbehalten.

## 15. Betroffenenrechte

Nach Maßgabe der gesetzlichen Voraussetzungen bestehen Rechte auf Auskunft
(Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung
(Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21). Erteilte
Einwilligungen können nach Art. 7 Abs. 3 mit Wirkung für die Zukunft widerrufen
werden. Beschwerden können bei einer Datenschutzaufsichtsbehörde eingelegt
werden (Art. 77).

Kontakt: info@mays-job-matcher.app.

## 16. Änderungen und Versionierung

Diese Erklärung wird versioniert. Wesentliche Änderungen an Funktionen,
Datenflüssen, Empfängern oder Rechtsgrundlagen führen zu einer neuen
Version. Eine neue Consent-Version löst nicht automatisch eine neue
Einwilligung aus; der Notice-Lifecycle und die Freigabeentscheidung sind
einzuhalten.

## 17. Interne Freigabepunkte (nicht veröffentlichen)

- `LEGAL_DECISION_REQUIRED`: Rechtsgrundlagen, Art. 9, Retention, Drittland.
- `PROVIDER_CONFIRMATION_REQUIRED`: Vercel, AWS/RIS, OpenRouter/Eden AI,
  Upstash/Resend, Jobquellen, AVV/DPA und Transfergarantien.
- `RIS_EVIDENCE_REQUIRED`: Profil-, Consent-, ApplicationV1-, Metrics-,
  Export-/Löschumfang.
- `RG09_TECHNICAL_VERIFICATION_REQUIRED`: Metrics-Felder, Isolation, Logging.
- `ERASURE_EVIDENCE_REQUIRED`: S3-Versionen, Backups, PITR, Privacy-Receipts.
- `OPERATOR_DECISION_REQUIRED`: öffentliche Veröffentlichung und
  Notice-Aktivierung.

Keine Aussage in diesem Entwurf ist eine erteilte rechtliche Freigabe oder eine
Behauptung, dass eine noch nicht verifizierte RIS-Funktion produktiv ist.
