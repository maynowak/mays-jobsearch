# JM-MOCEF-FA04 — Personal Career Knowledge

**Status:** IMPLEMENTED — REVIEW PENDING
**Basis:** `2e736073` (Integrationsbranch) · **Version:** 2.13.0 unverändert
**Letzte Checkpoints:** `5e710796` (Checkpoint A, Roundtrip), `0ec0a262` (Checkpoint B, Lokalisierung/Session-Grenze)

## Integration

- `CareerPlanningPanel` mit `buildCareerPlanning(applications, [], …)` in der Cockpit-Sektion.
- `CareerContextExchange` mit einem leeren `createCareerContext`-Basiskontext; Übernahme ausschließlich nach ausdrücklicher Bestätigung im Exchange (`onApply`).
- Keine neuen APIs, keine externe Recherche, keine erfundenen Fakten.

## Lokalisierung

- Der Exchange nutzt `useLang` mit 22 Schlüsseln je Sprache (`career.context.*`); Parität geprüft, jeder Schlüssel genau 2×.
- Validierungsfehler werden über ihren **Code** gerendert. Existiert kein sprachspezifischer Schlüssel, greift die generische lokalisierte Meldung; der rohe Key wird nie angezeigt. Bibliotheks-Fehlertexte erscheinen ausschließlich in der deutschen Oberfläche, in EN steht die lokalisierte Meldung.
- Die Bibliothek selbst (`contextExchange.ts`) enthält weiterhin deutsche Meldungen; sie werden in der Oberfläche nicht mehr direkt angezeigt. Eine vollständige Lokalisierung der Bibliothek bleibt offen.

## Funktionaler Roundtrip (Gate grün)

`npm run test:e2e:career-roundtrip` — Browser, DE:

| Fall | Ergebnis |
|---|---|
| Positiv | leerer Kontext → Import mit Quelle und Fakt → Vorschau → Bestätigung → Übernahme → erneuter Export enthält den Fakt (`after=1`), Erfolgsstatus bleibt nach der Parent-Aktualisierung sichtbar |
| Negativ | gleicher Import ohne Bestätigung → Übernahme blockiert, Kontext unverändert (`facts=0`) |

## F2 — verschwindende Erfolgsmeldung (behoben)

Der `baseContext`-Effekt löscht den Erfolgsstatus nicht mehr; er wird erst bei der nächsten Benutzereingabe zurückgesetzt. Die Rückgabe des Status nach dem Parent-Update ist im Gate geprüft.

## Session-Grenze

Der bestätigte Kontext lebt ausschließlich im Komponentenzustand. Es existiert **kein** autorisierter dauerhafter Speichervertrag für `CareerContextV1`; das wird in der Oberfläche jetzt ausdrücklich angezeigt. Eine dauerhafte Speicherung ist eine separate Produktentscheidung.

## Verifikation

| Prüfung | Ergebnis |
|---|---|
| `npm run build` | OK |
| Tests (Career-Module, Dashboard, ApplicationsSection) | 126/126 in dieser Runde; die Gesamtsuite aus der FA04-Erstrunde umfasste 179 Tests inklusive der damals beteiligten Komponenten |
| Roundtrip-Gate | PASS (positiv und negativ) |
| Visuelle Abnahme DE/EN × 1440/768/390 | 6 Kombinationen, Overflow 0 — **aus der FA04-Erstrunde, in dieser Runde nicht erneut ausgeführt** |

## Offen

1. Bibliotheks-Meldungen vollständig DE/EN (Oberfläche ist lokalisiert, die Lib nicht).
2. `evidenceStatus`/`synthetic` beim Import nicht normalisiert — Validierung erzwingt Quellenexistenz und `pending_user_review`, aber ein Import kann weiterhin `source_supported` deklarieren.
3. Keine dauerhafte Speicherung (bewusst, weil kein Vertrag existiert).
4. Independent Review der korrigierten Implementierung.
