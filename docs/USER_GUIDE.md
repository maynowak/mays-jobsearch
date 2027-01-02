# Benutzerhandbuch — May's Job Matcher

**Stand:** 2026-12-27 · Production `5ad627e` · Version 2.17.5

Diese Anleitung beschreibt die vorgesehenen und, soweit im Production-Stand
2.17.5 verifiziert, vorhandenen Bedienabläufe. Funktionen können je nach Login,
serverseitiger Freigabe/Test-Allowlist und passender Einwilligung deaktiviert
sein. Alle UI-Bezeichnungen entsprechen der deutschen Oberfläche; die
englischen Bezeichnungen stehen in Klammern, wo sie abweichen.

> KI-Ausgaben sind Vorschläge. Prüfe Bewertungen, Anschreiben und importierte
> Lebenslaufdaten immer selbst.

---

## 1. Einstieg und Anmeldung

1. Öffne [www.mays-job-matcher.app](https://www.mays-job-matcher.app/).
2. Für die Jobsuche kannst du direkt starten. Für Konto- und RIS-Funktionen
   wähle **Anmelden** (Sign in) und melde dich über den Cognito-Login an.
   Bewerbungen können ohne Login session-basiert genutzt werden; dauerhafte
   RIS-Speicherung braucht Login, serverseitige Freigabe/Test-Allowlist und eine
   passende Einwilligung.
3. Nach der Anmeldung öffnet sich **Profil** mit den sechs Bereichen:
   **Übersicht**, **Mein Profil**, **Lebenslauf**, **Bewerbungen**,
   **Job-Präferenzen**, **Einstellungen**.

Die Anmeldung ist keine Voraussetzung für den lokalen CV-Import oder den
strukturierten CV-Editor; diese arbeiten in der aktuellen Sitzung. Bestimmte
abgeleitete Sitzungsdaten können tab-lokal wiederhergestellt werden; Einzelheiten
und Grenzen stehen in Abschnitt 13.

---

## 2. Profil anlegen und bearbeiten

- **Übersicht** zeigt Konto-/Profilinformationen und den Speicherstatus.
- **Mein Profil** enthält die persönlichen Angaben und den Einstieg in den
  Lebenslauf-Workspace.
- **Einstellungen** enthält Sprache, Datenschutz-/Speicherinformationen und
  Einwilligungen.

Der Profil-Header und die Sidebar bleiben beim Wechsel zwischen den Bereichen
an derselben Position. Auf kleinen Bildschirmen ersetzt **Dashboard-Bereich
wählen** die Sidebar.

**Mein Konto** kann Kontoübersicht sowie Funktionen zu Passwort/E-Mail und die
opt-in-Kontolöschung anzeigen. Konto-Verwaltung und Kontolöschung sind auf
`main` vorhanden, aber nicht allgemein production-verifiziert; Löschfunktionen
sind standardmäßig deaktiviert und nur im ausdrücklich freigegebenen Testrahmen
sichtbar. Eine vollständige physische Löschung oder ein vollständiger
Kontoexport wird nicht zugesichert.

---

## 3. Stellen suchen und Ergebnisse verstehen

1. Starte auf der Startseite oder unter **Suche**.
2. Gib Fähigkeiten, eine Zielrolle und einen Ort ein; optional Umkreis,
   Arbeitsmodell und Arbeitszeit.
3. Starte die Suche. Die App lädt Stellen, wählt Kandidaten vor und bewertet
   maximal zehn davon per KI.
4. Alle bewerteten Treffer erscheinen mit Score und sind paginiert; die fünf
   besten erhalten zusätzlich Begründung und Vorbereitungsfrage. Für weitere
   Treffer ist kein zweiter Suchlauf nötig.

Jede Trefferkarte zeigt einen Score; die fünf besten zusätzlich eine
Begründung und eine Vorbereitungsfrage. Der Score ist eine KI-Einschätzung, keine Garantie.
Prüfe die Originalanzeige.

### ATS- und Anforderungsabdeckung

Die ATS-Analyse kann zusätzlich Rollen-/Titelmatch und **Anforderungsabdeckung**
auf Basis der tatsächlichen Stellenanzeige anzeigen. Reicht die Anzeige für eine
belastbare Bewertung nicht aus (etwa nur ein Titel oder sehr dünner Text),
erscheint **Nicht ausreichend bewertbar** statt einer scheinbar vollständigen
Abdeckung. Fehlende Nachweise werden als solche markiert; die Analyse ist eine
Entscheidungshilfe und keine Garantie für ein Bewerbungsergebnis.

---

## 4. Bewerbungen erstellen und verwalten

### Neue Bewerbung

1. Öffne **Profil → Bewerbungen**. Ohne Login bleiben die Daten in der Sitzung; dauerhafte Konto-Speicherung erfordert Login, Freigabe und Consent.
2. Wähle **Neue Bewerbung**.
3. Füge die Stellenbeschreibung ein, optional Stellenbezeichnung, Unternehmen,
   Standort und Original-URL.
4. Wähle **Als Entwurf anlegen**.

Im Session-Modus bleibt der Entwurf nur in dieser Sitzung; im RIS-Modus wird
er im Konto gespeichert. Die App zeigt den aktiven Modus an.

### Übersicht und Bearbeitung

- Bewerbungen lassen sich filtern, sortieren und in der Detailansicht öffnen.
- **Bewerbungsdaten bearbeiten** öffnet das Formular.
- Unverändertes Formular: Ein Tab- oder Bewerbungswechsel erfolgt sofort.
- Geändertes Formular: Es erscheint der Dialog **Ungespeicherte Änderungen**
  mit **Speichern und wechseln**, **Änderungen verwerfen** und
  **Weiter bearbeiten**.
- Schlägt das Speichern fehl, bleiben Dialog und alle Eingaben erhalten.

### Status, Verlauf und Wiedervorlagen

Die Detailansicht enthält Status, Verlauf, Kommunikation und Wiedervorlagen.
Statusänderungen und Löschungen werden bestätigt; im RIS-Modus wirken sie auf
den gespeicherten Datensatz.

---

## 5. Eigenes Anschreiben ohne KI

1. Öffne eine Bewerbung und den Tab **Dokumente**.
2. Wähle **Eigenes Anschreiben hinterlegen** (oder **bearbeiten**).
3. Schreibe den Text in **Dein Anschreibentext**. Die Vorschau aktualisiert
   sich live.
4. Wähle **Eigenes Anschreiben speichern**.

Wichtig:

- Es wird **keine KI** aufgerufen.
- Es wird **keine neue Anschreibenversion** erzeugt.
- Bereits vorhandene Versionen bleiben unverändert.
- Erfolg erscheint erst nach bestätigter Speicherung.
- Bei einem Speicherfehler bleibt dein Text im Editor erhalten.

Der Speichermodus wird angezeigt: **Nur für diese Sitzung gespeichert.** oder
**Über RIS in deinem Konto gespeichert.**

---

## 6. KI-Funktionen und ihre Grenzen

- **Anschreiben erstellen** öffnet den bestehenden KI-Assistenten.
- **Anschreiben mit KI verbessern** kann einen Entwurf überarbeiten und als
  Version speichern.
- **Aktuellen Entwurf als Version speichern** legt eine Version des aktuellen
  Textes an.

Grenzen:

- Die KI kann fehlerhafte oder allgemeine Texte liefern.
- Fehlende Anforderungen werden nicht erfunden; bei dünner Stellenbeschreibung
  bleibt der Text allgemeiner.
- Ein Modellausfall kann zu einem transparenten Provider-/Modell-Fallback
  führen; die Auswahl des Nutzers wird dabei nicht dauerhaft geändert.
- KI-Ausgaben sind keine rechtliche, fachliche oder persönliche Garantie.

---

## 7. Lebenslauf importieren

1. Öffne **Profil → Lebenslauf** oder den **CV-Workspace**.
2. Wähle **PDF importieren**.
3. Wähle eine PDF-Datei. Die Textextraktion läuft lokal im Browser; für diese
   lokale Extraktion wird die PDF-Datei nicht hochgeladen.
4. Nach **Lebenslauf analysiert** erscheint die Importvorschau.

Alternativ kannst du **Leeren Lebenslauf erstellen** oder einen vorhandenen
RIS-Lebenslauf importieren, sofern verfügbar.

Eine **optionale dauerhafte Speicherung** von CV/PDF in RIS ist nur über die
serverseitige BFF nach Login, Freigabe und passender Einwilligung möglich. Sie
ist von der lokalen Extraktion getrennt; ohne diese Voraussetzungen bleibt der
CV session-basiert. Die RIS-Speicherung von im Builder erzeugten PDFs ist auf
`main` vorhanden, aber nicht allgemein production-verifiziert (reale RIS-E2E
ausstehend).

---

## 8. Erkannte CV-Daten prüfen

Die Importvorschau zeigt erkannte Abschnitte und Prüfkandidaten:

- Abschnittsauswahl und Status (**Erkannt** / **Prüfung empfohlen**).
- **Details anzeigen** für die erkannten Zeilen.
- **Prüfliste** mit offenen, übernommenen und bewusst ausgeschlossenen
  Angaben.
- Filter nach Status, vorgeschlagenem Ziel und Grund.
- **Zuordnen zu** und **Übernehmen** bzw. **Nicht übernehmen**.
- Pagination, wenn mehr Kandidaten vorhanden sind.

Nichts wird automatisch übernommen. Erst **Angaben übernehmen** führt zur
Importauswahl; **Auswahl übernehmen** überträgt die bestätigten Angaben in den
Editor.

---

## 9. Strukturierten Lebenslauf bearbeiten

Der Editor enthält acht Abschnitte:

1. Persönliche Angaben
2. Berufliches Kurzprofil
3. Berufserfahrung
4. Ausbildung
5. Fähigkeiten
6. Projekte
7. Zertifikate
8. Sprachen und Links

Funktionen:

- **Alle Abschnitte aufklappen/einklappen** öffnet bzw. schließt alle
  Abschnitte gemeinsam.
- **Zum ersten Fehler** springt zum ersten Validierungsfehler, öffnet den
  betroffenen Abschnitt und fokussiert das Feld.
- **Vorschau** zeigt den Lebenslauf; **Klassisch**, **Modern** und **Kompakt**
  wechseln das Design.
- **PDF herunterladen** erzeugt die Datei lokal.
- **PDF dauerhaft speichern** ist nur mit Login, passender Einwilligung und
  serverseitiger RIS-Freigabe verfügbar; die Funktion ist auf `main`, aber nicht
  allgemein production-verifiziert.
- **Entwurf übernehmen** übernimmt den Editor-Stand in die Anwendung.

Eingaben bleiben bei reinen Ansichtsaktionen erhalten; Expand/Collapse und
Template-Wechsel speichern nichts und ändern keine CV-Daten.

---

## 10. Radar-Navigation verwenden

Im Fullpage-CV-Import und im strukturierten CV-Editor gibt es eine
Radar-Navigation:

- **Importübersicht** bzw. **Abschnittsübersicht** öffnet die Liste der Ziele.
- Marker zeigen Abschnitte, Prüfkandidaten und Aktionen; Status wird zusätzlich
  als Text/ARIA ausgegeben.
- Ein Klick oder die Tastatur (Enter) springt zum Ziel und fokussiert es.
- **Escape** schließt die Übersicht und gibt den Fokus zurück.
- Bei eingeklappten Abschnitten öffnet die Navigation den Zielabschnitt.
- Auf schmalen Bildschirmen ist der Radar über eine kompakte Schaltfläche
  erreichbar.

Die Marker werden nach Layoutänderungen (Expand/Collapse) neu gemessen; es
werden keine künstlichen Positionen verwendet.

---

## 11. Abschnitte auf- und einklappen

- **Alle Abschnitte aufklappen** öffnet alle einklappbaren Abschnitte.
- **Alle Abschnitte einklappen** schließt sie.
- Die Schaltfläche wechselt ihre Beschriftung abhängig vom Zustand und zeigt
  `aria-pressed`.
- Radar und Turbo-Hände bleiben dabei sichtbar.
- Einzelne Abschnitte können weiterhin über ihre Summary geöffnet werden.

Das Aufklappen ist **kein** Screenshot-Modus und löst keine KI-, ATS- oder
RIS-Anfrage aus.

---

## 12. Screenshot-Modus nutzen

- Im CV-Import: **📸 Screenshot-Ansicht** / **Screenshot-Ansicht beenden**.
- Im CV-Editor: **Ansicht wechseln**.

Im Screenshot-Modus werden Radar, Turbo-Hände und störende Bedienelemente
ausgeblendet; die Abschnitte werden für eine saubere Darstellung geöffnet.
Beim Verlassen wird der vorherige Aufklappzustand wiederhergestellt.

Der Screenshot-Modus erstellt **keinen** Screenshot und überträgt keine Daten.
Es ist eine reine Darstellungsansicht.

---

## 13. Session- und dauerhafte Speicherung unterscheiden

| Anzeige | Bedeutung |
| --- | --- |
| **Nur in dieser Sitzung** | Daten bleiben primär im Speicher des Tabs. Bestimmte abgeleitete Sitzungsdaten können nach Reload/Back-Forward bis zu 12 Stunden tab-lokal wiederhergestellt werden; das ist nicht unter allen Browserbedingungen garantiert. Roh-PDFs, extrahierte CV-Texte, Anschreibentexte, Tokens und Bewerbungsdaten werden nicht wiederhergestellt. |
| **In deinem Konto gespeichert** | Dauerhafte Speicherung über RIS, nur mit Login, serverseitiger Freigabe/Test-Allowlist, passender Einwilligung und freigegebener RIS-Funktion. |

- Session-Daten werden nicht automatisch ins Konto übertragen; die tab-lokale
  Wiederherstellung ist keine Kontospeicherung.
- RIS ist ein separat betriebener Dienst; die App erreicht ihn ausschließlich
  über die serverseitige BFF. RIS-Interna sind nicht Teil dieser Anwendung.
- Der RIS-Modus wird über eine serverseitige Capability-Prüfung aktiviert,
  nicht nur über ein UI-Flag.
- Fehlende Berechtigungen oder Einwilligungen halten die App im Session-Modus.
- Die Anmeldung bleibt tab-lokal im `sessionStorage`; andere Tabs desselben
  Ursprungs erhalten nur Identitäts-/Steuerereignisse, keine CV-, Bewerbungs-
  oder Suchprofilinhalte.
- Abmeldung, Identitätswechsel, Ablauf, Widerruf oder Löschung beenden bzw.
  bereinigen die bisherige Session-Sicht.

---

## 14. Einwilligungen und Datenlöschung verstehen

Unter **Einstellungen → Datenschutz & Datenspeicherung** siehst du – sofern die
jeweilige Funktion freigeschaltet ist – den Status der getrennten
Einwilligungen für:

- Anwendungs-/Bewerbungsspeicherung,
- CV-Speicherung,
- Suchprofil-Speicherung.

Steuerung und Status kommen aus der serverseitigen RIS-BFF; UI-Flags allein
schalten keine Speicherung frei. Je nach RIS-Konfiguration können Schaltflächen
zum Erteilen oder Widerrufen fehlen oder deaktiviert sein; eine frische
Production-E2E für Erteilen/Widerrufen/Erneut-Erteilen ist nicht verifiziert.
Nicht jede Einwilligungsart ist in jeder Konfiguration freigegeben;
insbesondere die Anwendungsspeicherung kann als Kandidat/DRAFT nicht erteilbar
sein.

Widerruf und Löschung wirken auf die jeweilige freigegebene RIS-Funktion;
bereits gespeicherte Daten werden nach dem dokumentierten RIS-Löschpfad
behandelt. Dieser kann zunächst nur einen Löschmarker setzen. Die App behauptet
keine sofortige physische Löschung, keinen Backup-Purge und keinen vollständigen
Kontoexport; vollständige Lösch-, Export- und Aufbewahrungsverträge sind nicht
production-verifiziert und benötigen RIS-, Privacy- und Legal-Freigabe.

Weitere Informationen:

- [Datenschutzerklärung](https://www.mays-job-matcher.app/datenschutz)
- [Datenschutzprinzipien](https://www.mays-job-matcher.app/datenschutzprinzipien)
- [Security & Privacy (Wiki)](wiki/Security-and-Privacy.md)

---

## 15. MOCEF- und Career-Funktionen

Unter **Bewerbungen → MOCEF-Bewerbungsaustausch** kannst du ausgewählte oder
autorisierte Bewerbungen als MOCEF-Markdown (MOCEF/1) exportieren. Das Dokument
enthält genau einen maschinenlesbaren JSON-Block. Kontaktdaten, Notizen,
Anschreiben und CV-Inhalte sind standardmäßig ausgeschlossen; weitere Felder
werden nur nach ausdrücklicher Auswahl aufgenommen. Eine externe KI-Chat kann
das Markdown bearbeiten; du prüfst die Importvorschau und bestätigst einen
sessionlokalen Import/Apply selbst. Konflikte oder veraltete Versionen werden
angezeigt; nichts wird automatisch gesendet, gelöscht oder still überschrieben.

**Remote-MOCEF-Apply** (Massenimport in RIS) ist blockiert; die Funktion bleibt
im Session-Modus. Autorisierter RIS-Export und sessionlokaler Import bleiben
verfügbar. Der read-only Portfolio-Vergleich, das **Career Dashboard** und der
**Career Context** (z. B. Fristen, Wiedervorlagen, Interviewtermine und
Quellenherkunft, soweit in deinem Datenbestand vorhanden) sind getrennte
Ansichten und ersetzen keine eigene Prüfung. Der Hilfe-Button **Hey, guck mal!**
zeigt eine statische, KI-generierte Produktgrafik (Version 2.17.4, nur deutsche
Beschriftung; die englische UI weist darauf hin). Dabei wird keine KI zur
Laufzeit aufgerufen und kein externer Bildanbieter geladen.

---

## Tipps und Grenzen

- Prüfe KI-Scores und Anschreiben immer an der Originalanzeige.
- Ein Modell kann trotz Katalog temporär nicht verfügbar sein; die App nutzt
  dann transparent einen passenden Fallback.
- Bei dünnen oder rein titelbasierten Anzeigen kann die ATS-Anforderungsabdeckung
  **Nicht ausreichend bewertbar** lauten; ergänze dann die Originalanzeige.
- Der PDF-Import ist eine lokale Textextraktion, keine OCR-Garantie für
  Scans.
- Zwei-Spalten-PDFs und ungewöhnliche Layouts können die Erkennung
  einschränken; prüfe die Vorschläge in der Prüfliste.
- Bei fehlenden Berechtigungen bleiben RIS-Funktionen bewusst deaktiviert.

---

## 16. Entwicklungsstand und bewusst begrenzte Funktionen

Der Production-Stand 2.17.5 enthält nicht jede auf `main` oder auf
Feature-Branches vorhandene Funktion im allgemeinen Betrieb:

| Bereich | Status | Bedeutung für die Nutzung |
| --- | --- | --- |
| MOCEF/1 Exchange, Career Dashboard, Career Context, Portfolio-Vergleich | `PRODUCTION_VERIFIED` | In 2.17.5 verfügbar; QA mit gefüllten Produktionsdaten und Remote-Apply bleiben ausgeschlossen bzw. nicht verifiziert. |
| Remote-MOCEF-Apply | `BLOCKED` | Massenimport in RIS ist deaktiviert; Import/Apply bleibt sessionlokal. |
| Builder-PDF in RIS speichern | `MERGED_NOT_PRODUCTION_VERIFIED` | Auf `main` vorhanden; reale RIS-E2E und abschließende Privacy-Bestätigung für generierte PDFs ausstehend. |
| Remote-Bewerbungsschreibzugriffe | `MERGED_NOT_PRODUCTION_VERIFIED` | Auf `main` vorhanden; reale RIS-Persistenz und gefüllte Produktionsdaten-QA nicht verifiziert. |
| Konto-Verwaltung und opt-in-Kontolöschung | `MERGED_NOT_PRODUCTION_VERIFIED` | Standardmäßig deaktiviert; keine verifizierte Production-Mutation, kein vollständiger Lösch-/Exportvertrag. |
| Strukturierte CV-Dauerprofile | `PREVIEW_VERIFIED` | Nur Preview-Branch, nicht in `main`/Production; Flags standardmäßig aus, Consent-Notice noch DRAFT. |
| Tab-lokale Sitzungswiederherstellung | `MERGED_NOT_PRODUCTION_VERIFIED` | Auf `main`/im Bundle; keine frische authentisierte Production-Browser-E2E, keine Garantie unter allen Browserbedingungen. |
| Frische Consent-Mutations-E2E | `NOT_VERIFIED` | Erteilen/Widerrufen/Erneut-Erteilen wurde nicht frisch in Production gegen gefüllte Daten geprüft. |
| HR-Arbeitsbereich | `IMPLEMENTED_LOCAL` | Nicht gemergt und nicht deployed; keine HR-Funktion in Production. Siehe [HR-Entwicklungsstatus](HR_DEVELOPMENT_STATUS.md). |
| Vollständige physische Löschung, Export, Aufbewahrung | `BLOCKED` | Keine Zusage für physischen Purge, Backup-Löschung oder vollständigen Kontoexport. |
| Gefüllte Produktionsdaten-QA | `NOT_VERIFIED` | QA-Konto war leer; synthetische/demo-Daten decken Lastfälle nur lokal ab. |
