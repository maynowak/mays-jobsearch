# Produktpositionierung — May’s Job Matcher

**Status:** Strategieentwurf für Orchestra A · **Stand:** 2026-12-08
**Produktbasis:** Production 2.11.0, Release-Commit `bf2da3e6`
**Zweck:** Verständliche, belegbare Positionierung für öffentliche Seiten und Marketingmaßnahmen. Keine Produktimplementierung.

---

## 1. Zentraler Claim

**„Finde Jobs, die wirklich zu dir passen.“**

Der Claim ist bewusst als Orientierung formuliert, nicht als Erfolgsgarantie. May’s Job Matcher ist keine klassische Jobbörse mit maximaler Stellenmenge, sondern eine individuelle Jobsuche mit KI-gestütztem Vergleich und einem strukturierten Bewerbungs-Arbeitsbereich.

### Kurzbeschreibung (ca. 50 Wörter)

May’s Job Matcher verbindet Stellensuche, KI-gestütztes Job-Matching, Lebenslaufanalyse und Bewerbungsverwaltung in einer Anwendung. Du kannst ohne Anmeldung starten und deine Passung vergleichen; im Konto-Bereich organisierst du Bewerbungen ohne Login sitzungsbasiert, dauerhaft erst nach Login im begrenzten Pilotbetrieb – mit klarer Kontrolle darüber, welche Daten nur in der Sitzung bleiben.

### Ausführliche Beschreibung (ca. 140 Wörter)

May’s Job Matcher hilft Menschen, ihre Jobsuche nicht nur zu sammeln, sondern bewusster zu führen. Die Anwendung durchsucht verfügbare Stellenquellen, wählt Stellenangebote vor und kann sie optional per KI gegen das eigene Profil bewerten – mit Passungsbewertung, Begründung und einer Vorbereitungsfrage. Für die ausgewählte Stelle lassen sich Anforderungen und Qualifikationen in einer ATS-orientierten Analyse vergleichen. Ein lokaler PDF-Import und ein strukturierter Lebenslauf-Editor unterstützen die Vorbereitung der Unterlagen; im Konto-Bereich lassen sich Bewerbungen, Status, Verlauf und Wiedervorlagen auch ohne Login sitzungsbasiert organisieren; dauerhaft erst nach Login und separater Einwilligung im begrenzten Pilotbetrieb. KI-Ausgaben sind Vorschläge und ersetzen keine eigene Prüfung.

---

## 2. Zentrale Nutzenargumente

1. **Relevanz statt unübersichtlicher Trefferlisten.** Die Suche kombiniert Stellenquellen, Keyword-Vorauswahl und optionale KI-Bewertung; die wichtigsten Treffer werden mit Passungsbewertung, Begründung und Vorbereitungsfrage eingeordnet.
   *Grenze:* Die Passungsbewertung ist eine KI-Einschätzung, keine Einstellungsgarantie.

2. **Anforderungen und eigene Qualifikationen sichtbar vergleichen.** Die ATS-orientierte Analyse zeigt Übereinstimmungen, Lücken und Verbesserungsvorschläge für eine konkrete Stelle.
   *Grenze:* Keine Garantie für ein bestimmtes ATS-Ergebnis; die Analyse ist eine Entscheidungshilfe.

3. **Bewerbungen wirklich organisieren.** Entwürfe, Statusverlauf, Wiedervorlagen und Anschreiben bleiben in einem Arbeitsbereich zusammen – statt über Notizen, Tabellen und Dateien verteilt zu sein.

4. **Lebenslauf mit Kontrolle bearbeiten.** PDF-Textextraktion im Browser, Importprüfung, strukturierter Editor, Vorschau und PDF-Export; der extrahierte Text wird für die gewählte CV-/Profilanalyse verarbeitet; KI-Formulierungen sind separate explizite Aktionen. Die dauerhafte Speicherung ist optional und – im freigegebenen begrenzter Pilotbetrieb – an Konto und Einwilligung gebunden; die CV-Einwilligung enthält einen expliziten Art.-9-Hinweis.
   *Grenze:* Der Import ist keine OCR-Garantie; ungewöhnliche Layouts können Prüfung erfordern.

5. **Datenschutzentscheidungen sichtbar machen.** Sitzungs- und Kontospeicherung sind getrennt; Anwendungs-, CV- und Suchprofil-Speicherung haben separate Einwilligungen.
   *Grenze:* Keine pauschale „anonym“- oder „DSGVO-konform“-Behauptung; die konkreten Datenflüsse müssen auf jeder Seite korrekt erklärt werden.

---

## 3. Zielgruppenspezifische Botschaften

| Zielgruppe | Botschaft | Belegbare Funktion |
|---|---|---|
| Aktiv suchende Tech-/Digital-Fachkräfte | „Mehr Signal im Match: Stelle, Fähigkeiten und ATS-Perspektive an einem Ort.“ | Suche, KI-Matching, ATS-Analyse, CV-Arbeitsbereich |
| Menschen mit vielen laufenden Bewerbungen | „Behalte Bewerbungen, Status und Wiedervorlagen im Griff.“ | Bewerbungsverwaltung, Statusverlauf, Wiedervorlagen |
| Berufseinsteiger, Quereinsteiger, Wiedereinsteiger | „Mach sichtbar, was deine Erfahrung für neue Rollen qualifiziert.“ | CV-Import/-Editor, Suchprofile, ATS-Analyse |
| Datenschutzbewusste Bewerber | „Du entscheidest, was nur in der Sitzung bleibt und was – wo freigeschaltet – dauerhaft gespeichert wird.“ | Sitzungs-/Konto-Modus, Einwilligungsbereich |
| Nutzer externer KI-Assistenten | „Bring deine Bewerbungsdaten kontrolliert in deinen KI-Workflow – mit manueller Prüfung.“ | MOCEF-Export/-Import, externe KI-Zusammenarbeit |
| Bewerber im öffentlichen Dienst | „Strukturiere Unterlagen und behalte Fristen im Blick.“ | Bewerbungsverwaltung, CV-Arbeitsbereich; **kein** spezieller Public-Sector-Workflow belegt |

Die ersten beiden Gruppen sind die primäre Marketingpriorität. Die dritte Gruppe ist eine sinnvolle zweite Welle. Datenschutz und externe KI sind Differenzierungs- und Vertrauensbotschaften, keine alleinige Massenakquise.

---

## 4. Beweisbare Differenzierungsmerkmale

| Merkmal | Beleg | Marketinggrenze |
|---|---|---|
| Mehrere Schritte in einer Anwendung | `README.md` Funktionsübersicht: Suche, Matching, Bewerbungen, CV | Nicht „alles automatisch“; Nutzer prüft |
| KI-gestützter Stellen-/Profilvergleich | `README.md`; `src/components/Results.tsx`; `/api/match` | Passungsbewertung ist eine Einschätzung, keine Garantie |
| ATS-orientierte Analyse | `README.md`; `docs/API_CONTRACT.md`; `/api/ats-analysis` | Keine ATS-Zertifizierung, kein garantiertes Ranking |
| Strukturierte Bewerbungsverwaltung | `README.md`; `ApplicationsSection` | Ohne Login sitzungsbasiert; dauerhafte Konto-Speicherung nur nach Login im begrenzten Pilotbetrieb; Löschvermerk, nicht immer physisch |
| Lebenslauf-Arbeitsbereich | `README.md`; `docs/USER_GUIDE.md` | PDF-Import lokal; KI-Textübermittlung nur mit Einwilligung |
| Externe KI-Zusammenarbeit über MOCEF | `docs/architecture/career-intelligence/MOCEF-AI-COLLABORATION-GUIDE-V1.md` | Manueller Markdown-Austausch; Remote-Writes in der aktuellen Version weiterhin blockiert (seit 2.9.0) |
| Transparente Einwilligungen | `README.md`; Einwilligungsbereich; `docs/wiki/Security-and-Privacy.md` | Keine pauschale Datenschutzgarantie |

---

## 5. Was wir nicht behaupten

- Keine Garantie auf Einladungen, Einstellungen oder „100 % passende“ Jobs.
- Keine Garantie auf ein bestimmtes ATS-Ergebnis oder Ranking.
- Keine Aussage „alle Jobbörsen“ oder „alle Stellen“; die verfügbaren Quellen sind konfigurations- und tagesabhängig.
- Keine pauschale Anonymität, keine „DSGVO-Konformität“ als Siegel ohne Prüfung.
- Keine automatische ChatGPT-/KI-Integration; MOCEF ist ein kontrollierter, manueller Austausch, keine direkte Schreibverbindung.
- Keine unbegrenzte kostenlose KI-Nutzung und keine Preisversprechen ohne Produktentscheidung.
- Keine dauerhafte Speicherung als Standard; sie erfordert Konto, Capability, passende Einwilligung und den freigegebenen begrenzter Pilotbetrieb.
- Keine Aussage, dass ein PDF generell nicht verarbeitet wird: Der Import liest die Datei lokal; extrahierter Text kann für KI-Funktionen mit Einwilligung übermittelt werden.

---

## 6. Tonalität

- Deutsch, klar, ruhig, ohne Hype.
- „Du“-Ansprache auf öffentlichen Seiten, sachliche Hinweise bei rechtlichen Themen.
- Nutzen zuerst, Technik danach.
- Jede Seite nennt die Grenze der KI und den nächsten sicheren Schritt.
- Keine Angstmache, keine Diskriminierung, keine Versprechen über Bewerbungserfolge.

---

## 7. Evidenzreferenzen

- `README.md` — Funktionsübersicht und Speicher-/Einwilligungsgrenzen.
- `docs/USER_GUIDE.md` — tatsächliche Bedienabläufe, CV-Import, Anwendungen, Speicherung.
- `docs/ARCHITECTURE.md` — BFF, Matching, ATS, CV, RIS-Grenze, MOCEF.
- `docs/API_CONTRACT.md` — `/api/match`, `/api/ats-analysis`, `/api/profile`, CV-Improvement.
- `docs/architecture/career-intelligence/MOCEF-AI-COLLABORATION-GUIDE-V1.md` — manueller KI-Austausch und Verbote.
- `docs/wiki/Security-and-Privacy.md` — PDF-/Sitzungs-/Einwilligungsgrenzen.
- `docs/reports/JM-MARKETING-02-PRODUCT-POSITIONING-LANDING-PAGE-REPORT.md` — bestehende Landing-Claims und Wahrheitsprüfung.
