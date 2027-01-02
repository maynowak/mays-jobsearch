# FAQ

> **Stand 2026-12-29 (R-316):** Abgeglichen mit `main` `5ad627ea` / `v2.17.5`; Grenzen zu RIS-Speicherung, Consent und Produktion bleiben wie unten beschrieben. Keine Runtime-/Rechte-Änderung.

**Brauche ich ein Konto?**
Für die Jobsuche nicht. Für RIS-gespeicherte Bewerbungen, CVs und
Suchprofile ist Login plus Freigabe/Einwilligung nötig.

**Wird mein CV-PDF hochgeladen?**
Bei der lokalen Analyse im Browser nicht als Datei: Die Textextraktion läuft im Browser; für die Profilerstellung wird nur der extrahierte Text verwendet. Eine **optionale dauerhafte Speicherung in RIS** (`/api/ris/cvs`, z. B. „PDF dauerhaft speichern“/„In RIS speichern“) ist ein separater Pfad und nur mit Login, serverseitiger Allowlist/Capability und passender Einwilligung möglich; die Grenze für generierte PDFs bleibt eine offene Datenschutz-/Legal-Entscheidung.

**Was ist der Unterschied zwischen Session und RIS?**
Session bleibt tab-lokal (tab-lokale Recovery ist identitätsgebunden und begrenzt; sie ist keine dauerhafte Kontospeicherung). RIS speichert dauerhaft im Konto, sofern die Capability-, Allowlist- und Consent-Gates erfüllt sind und die jeweilige Funktion aktiviert ist.

**Erstellt ein eigenes Anschreiben eine neue Version?**
Nein. Es ändert nur den Entwurf; bestehende Versionen bleiben unverändert.

**Ist die KI-Ausgabe garantiert?**
Nein. Sie ist ein Vorschlag; prüfe Originalanzeige und Text.

**Was macht der Screenshot-Modus?**
Er blendet Radar und schwebende Bedienelemente für eine saubere Darstellung
aus. Es wird kein Screenshot erstellt oder übertragen.

**Warum ist der CV-Editor-Radar manchmal nicht sichtbar?**
Im Screenshot-Modus wird er bewusst ausgeblendet. Beim Verlassen erscheint er
wieder.

**Warum schlägt `cv-builder-workflow-02a` fehl?**
Der Test erwartet einen veralteten Buttontext. Das ist eine Test-Altlast, keine
Produktregression.
