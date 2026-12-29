# Missionen – Design

**Ziel:** Bewerbungen lassen sich zu einer Jobsuche („Mission“) mit Zeitraum, Intention und Ziel bündeln.
Vorlage waren zwei Entwürfe („Kapitel“ und „Missionen“). Übernommen ist das jeweils Beste daraus, im bestehenden JobPilot-Look.

## Verhalten

- **Dashboard:** Oben steht eine Auswahl aus „Alle“ und den laufenden Missionen. Kacheln, Suche und Karten beziehen sich auf die Auswahl. Sie bleibt nach dem Neuladen erhalten. „Alle“ entspricht dem bisherigen Dashboard.
- **Kopfbereich der gewählten Mission:** Intention, Ziel, Fortschritt (gesamt und diese Woche), Antwortquote und Flugbahn. Der Flieger steht auf der weitesten Stufe, die aktuell eine Bewerbung hat: Start, Beworben, Stufe weiter, Zusage.
- **Mehrere Missionen** können gleichzeitig laufen. Status: `aktiv`, `pausiert`, `abgeschlossen`.
- **Pflichtfelder:** Name und Startdatum. Ohne Enddatum ist das Ende offen.
- **Zuordnung:** Eine Bewerbung gehört zu höchstens einer Mission. Neue Bewerbungen übernehmen die gewählte Mission, auch über das Bookmarklet. Beim Anlegen sind Bewerbungen ohne Mission aus dem Zeitraum vorausgewählt. Beim Anlegen und Bearbeiten lässt sich außerdem jede Bewerbung einzeln an- oder abwählen, auch aus anderen Missionen.
- **Abschließen:** Ergebnis `erreicht` oder `abgebrochen`, optional Zusage und Rückblick. Die gewählte Zusage bekommt den Status „Angenommen“. Offene Bewerbungen bleiben unverändert, werden auf „Keine Antwort“ gesetzt (außer geplante, die nie verschickt wurden) oder ziehen in eine andere laufende Mission um. Statuswechsel landen im Verlauf.
- **Wieder aufnehmen:** Setzt die Mission auf `aktiv` und entfernt Ergebnis und Abschlussdatum. Der Rückblick bleibt.
- **Löschen:** Bewerbungen bleiben erhalten, ohne Mission.
- **Alle Missionen (`/missionen`):** Zeitleiste und Liste mit Statusverteilung, Antwortquote und Ergebnis.

## Kennzahlen

- **Verschickt:** alle Bewerbungen außer „In Planung“. Zählt für die Bewerbungsziele.
- **Antwortquote:** Anteil der verschickten mit „Stufe weiter“, „Angenommen“ oder „Abgelehnt“.
- **Diese Woche:** verschickt mit Bewerbungsdatum seit Montag.

Das Frontend berechnet sie aus den ohnehin geladenen Bewerbungen.

## Technik

- Neue Tabelle `missionen`, neue Spalte `bewerbungen.mission_id` (`ON DELETE SET NULL`). Keine Änderung an bestehenden Daten.
- `PUT /api/bewerbungen/:id` ohne `mission_id` lässt die Zuordnung unverändert, damit ältere Clients nichts löschen.
- Endpunkte in `backend/missionen.js`: `GET`/`POST /api/missionen`, `PUT`/`DELETE /api/missionen/:id`, `PATCH /api/missionen/:id/status`, `POST /api/missionen/:id/abschluss`. Jeder Zugriff prüft den Besitzer.
- Der Demo-Modus bildet dasselbe im `localStorage` ab.

## Nicht enthalten

Seitenleiste, Termine, Kontakte und Unterlagen (kommen mit dem neuen Seitenlayout), Farben und Skill-Tags pro Mission.
