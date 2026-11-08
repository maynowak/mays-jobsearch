# MAYS-JOBSEARCH-APPLICATION-STORAGE-CONSENT-V1-REVIEW

**Status:** DRAFT — NOT APPROVED — NOT FOR PUBLICATION
**Purpose:** `application-storage`
**Review version:** `2026-11-07-review-1`
**RIS notice candidate:** `application-storage / 1.0 / DRAFT`
**Legal approval:** NONE
**Effective from:** not set

> Dieser Text ist ein Freigabekandidat für eine separate, freiwillige
> Speichereinwilligung. Er ist keine allgemeine Datenschutzerklärung und keine
> rechtliche Freigabe. Er darf erst nach ausdrücklicher Betreiber- und
> Rechtsfreigabe veröffentlicht oder für Grants verwendet werden.

## 1. Verantwortliche Stelle

Verantwortlich für die Verarbeitung im Rahmen von May’s Job Matcher ist:

Maymilly Nowak
Pestalozzistraße 16b
64720 Michelstadt
Deutschland
E-Mail: info@mays-job-matcher.app
Website: https://www.mays-job-matcher.app

Mays-RIS wird als eigenständiger technischer Dienst für Anmeldung,
Profilverwaltung, Consent-Persistenz und die optionale ApplicationV1-Speicherung
genutzt. Die konkrete Verantwortungs- und Auftragsverarbeitungszuordnung ist
gesondert zu bestätigen: `LEGAL_DECISION_REQUIRED`.

## 2. Wofür werden Bewerbungsdaten dauerhaft gespeichert?

Die freiwillige Speicherung ermöglicht es, Bewerbungen und zugehörige
Dokumente in einem Benutzerkonto wiederzufinden, den Bearbeitungsstand
fortzuführen, Anschreibenversionen zu verwalten und die Bewerbung später zu
exportieren oder zu löschen.

Die Speicherung ist **nicht** erforderlich für:

- die reine Stellensuche,
- die einmalige KI-gestützte Aufbereitung einer Stellenanzeige,
- die einmalige CV-Analyse,
- die Nutzung der Anwendung ohne dauerhaftes Benutzerkonto.

## 3. Welche Datenkategorien sind betroffen?

Je nach genutzter Funktion können insbesondere gespeichert werden:

- Bewerbungs-ID, Benutzer-/Owner-Zuordnung und Tenant-Kontext,
- Stellenreferenz (Job-ID, Titel, Unternehmen, Ort, Quelle, optionale URL),
- Bewerbungsstatus und Statusverlauf,
- Bewerbungsdatum, Bewerbungskanal, Kontaktangaben,
- Notizen, Gehaltsangaben und optionale Wiedervorlage,
- Anschreibenentwurf und Anschreibenversionen,
- eine CV-Referenz (`cvId`/`documentId`/Label), sofern eine CV-Datei
  separat gespeichert und freigegeben wurde,
- technische Zeitstempel und Versionsnummern.

**Nicht** Bestandteil dieser Einwilligung sind:

- die dauerhafte Speicherung von CV-Rohdateien oder PDF-Bytes,
- die Speicherung von Suchprofilen oder ATS-Profilen,
- die Übermittlung an externe KI-Anbieter,
- die Verarbeitung besonderer Kategorien personenbezogener Daten nach Art. 9
  DSGVO, soweit dafür keine gesonderte Grundlage und Freigabe vorliegt.

## 4. Welche RIS-Dienste sind beteiligt?

Vorgesehen sind ausschließlich die für diese Funktion erforderlichen
RIS-Dienste:

- Partner-Consent-API für Status, Grant, Widerruf und Historie,
- ApplicationV1-API für die eigentliche Bewerbungsspeicherung,
- Metrics-API für aggregierte Bewerbungskennzahlen, sofern gesondert
  freigegeben,
- Export- und Löschfunktionen im veröffentlichten Partnervertrag.

Die konkrete Verarbeitung, Aufbewahrung und Löschung innerhalb von RIS muss
durch den RIS-Verantwortungsbereich bestätigt werden:
`RIS_EVIDENCE_REQUIRED`.

## 5. Was ist freiwillig?

Die dauerhafte Speicherung von Bewerbungsdaten ist freiwillig. Sie ist keine
Voraussetzung für die Nutzung der Stellensuche, der KI-Aufbereitung oder der
Anmeldung.

Die Einwilligung wird nicht vorausgewählt. Ohne ausdrückliche Entscheidung
erfolgt keine dauerhafte Speicherung.

## 6. Was geschieht bei Ablehnung?

Bei Ablehnung bleiben Bewerbungen in der laufenden Sitzung nutzbar, soweit die
jeweilige Funktion dies unterstützt. Es erfolgt keine dauerhafte
ApplicationV1-Speicherung. Es werden keine Funktionen allein wegen der
Ablehnung gesperrt, die keine dauerhafte Speicherung erfordern.

## 7. Wie lange werden die Daten gespeichert?

Die konkrete Aufbewahrungsfrist ist noch nicht freigegeben:
`RETENTION_DECISION_REQUIRED`.

Vorgesehen ist eine zweckbezogene Aufbewahrung. Gelöschte oder widerrufene
Bewerbungen können in Backups, replizierten Speichern, S3-Versionen oder
Point-in-Time-Recovery noch für technisch bedingte Restfristen vorhanden sein.
Eine sofortige vollständige Löschung aller Kopien wird nicht zugesagt.

Die endgültige Frist muss in der gemeinsamen Retention-Matrix dokumentiert und
von der verantwortlichen Stelle freigegeben werden.

## 8. Abruf, Änderung, Export und Löschung

Vorgesehene Rechte und Funktionen:

- Abruf des aktuellen Bewerbungsstatus und der gespeicherten Bewerbung,
- Berichtigung über die Anwendung,
- Export der eigenen Bewerbungsdaten über die autorisierte Backend-Funktion,
- Löschung über die Anwendung oder den vorgesehenen Betreiberweg.

Ein erfolgreicher API-Delete bestätigt nicht automatisch die Löschung aller
S3-Versionen, Backups oder sonstigen technischen Kopien. Der bestätigte
Löschumfang muss gesondert nachgewiesen werden:
`ERASURE_EVIDENCE_REQUIRED`.

## 9. Widerruf der Einwilligung

Die Einwilligung kann jederzeit mit Wirkung für die Zukunft widerrufen werden.
Der Widerruf:

- stoppt neue optionale ApplicationV1-Speicherung,
- beseitigt nicht automatisch die Rechtmäßigkeit der bis dahin erfolgten
  Verarbeitung,
- ist von der Löschung bereits gespeicherter Daten zu unterscheiden,
- lässt gesetzliche Aufbewahrungspflichten unberührt.

Nach dem Widerruf bleibt der Status abrufbar; neue Grants sind nur nach einer
neuen, freigegebenen Entscheidung möglich.

## 10. Werden Daten an externe KI-Dienste übermittelt?

Diese Einwilligung erfasst **keine** Übermittlung an externe KI-Dienste.

KI-Funktionen können separate Verarbeitungen auslösen, insbesondere bei
CV-Analyse, Matching, Anschreiben oder ATS-Auswertung. Dafür gelten die
jeweiligen Funktionshinweise und die allgemeine Datenschutzerklärung. Eine
Zustimmung zur Bewerbungsspeicherung ist keine Zustimmung zur KI-Verarbeitung.

## 11. Was ausdrücklich nicht von dieser Einwilligung erfasst ist

Nicht erfasst sind insbesondere:

- `cv_storage` (dauerhafte CV-Speicherung),
- `search_profile_storage` (Such- und ATS-Profile),
- externe KI-Verarbeitung,
- E-Mail-Benachrichtigungen und Alerts,
- Metrics-Verarbeitung, soweit sie nicht gesondert informiert und freigegeben
  ist,
- Verarbeitungen, die auf einer anderen Rechtsgrundlage beruhen.

Die Zwecke sind voneinander unabhängig. Eine Zustimmung zu einem Zweck ist
keine Zustimmung zu einem anderen Zweck.

## 12. Rechtsgrundlage und besondere Kategorien

Die Rechtsgrundlage für die freiwillige Speicherung ist noch nicht abschließend
festgelegt: `LEGAL_DECISION_REQUIRED`.

Als Kandidat kommt eine Einwilligung nach Art. 6 Abs. 1 Buchst. a DSGVO in
Betracht. Ob für einzelne Bestandteile stattdessen Vertragserfüllung, eine
gesetzliche Pflicht oder eine andere Grundlage einschlägig ist, muss für jede
Verarbeitung gesondert geprüft werden.

Lebensläufe, Anschreiben und Bewerbungsunterlagen können besondere Kategorien
personenbezogener Daten nach Art. 9 DSGVO enthalten (z. B. Gesundheits-,
Religions- oder Gewerkschaftsangaben). Dafür ist eine gesonderte Art.-9-Prüfung
und gegebenenfalls eine ausdrückliche Einwilligung erforderlich:
`ART9_REVIEW_REQUIRED`.

## 13. Notice-Version und Freigabezustand

Dieser Text ist der Kandidat für:

```text
purpose: application-storage
noticeVersion: 1.0
noticeState: DRAFT
legalApprovalRef: NONE
effectiveFrom: not set
```

Die Jobsearch-interne Draft-Kennung `2026-11-04-draft-1` ist **nicht**
automatisch identisch mit RIS `application-storage / 1.0 / DRAFT`. Die
verbindliche Zuordnung erfolgt in
`docs/legal/JM-RIS-CONSENT-VERSION-MAPPING-V1.md`.

Neue Grants sind nur zulässig, wenn:

1. die Notice den Zustand `APPROVED` oder `ACTIVE` hat,
2. eine dokumentierte Freigabe referenziert ist,
3. die Version und der Text-Hash übereinstimmen,
4. die serverseitige Konfiguration dies bestätigt.

`DRAFT`, `SUPERSEDED` und unbekannte Zustände sind für neue Grants gesperrt.

## 14. Release-Gate

Dieser Entwurf darf erst verwendet werden, wenn:

- die verantwortliche Stelle den Text freigegeben hat,
- die Rechtsgrundlage und die Art.-9-Bewertung dokumentiert sind,
- die Retention- und Erasure-Regeln freigegeben sind,
- die RIS-Notice den Zustand `APPROVED` oder `ACTIVE` erreicht hat,
- der Text-Hash und die Version unveränderlich verknüpft sind,
- die UI den konkreten Text vor der Zustimmung zugänglich macht,
- der serverseitige Gate unabhängig vom UI fail-closed bleibt.

Bis dahin bleibt der Grant gesperrt. Dieser Entwurf ist **keine Einwilligung**
und darf nicht als erteilte Zustimmung angezeigt werden.
