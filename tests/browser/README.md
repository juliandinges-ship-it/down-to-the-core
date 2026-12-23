# Browser-Tests (Playwright)

Starten das Spiel in einem echten Chromium mit einer Babylon-Attrappe (`stub.js`) und prüfen Startmenü,
Laden/Speichern, Läden, Bahn, Sortierer, Übersicht, Karte und Neustart-Bonus.

```
python3 -m http.server 8765        # im Projektordner
python3 tests/browser/smoke.py     # neues Spiel
python3 tests/browser/smoke2.py    # gespeicherten Spielstand laden
```
Alle auf einmal (zwei nebeneinander, rund 6 Minuten): `python3 tests/browser/alle.py`. Zählt nur als bestanden, was mit 0 endet und
weder einen Python-Abbruch noch einen unerwarteten Seitenfehler ausgibt.

Voraussetzung: `pip install playwright && playwright install chromium`.
Die Logik-/Simulationstests laufen ohne Browser: `npm test` bzw. `node tests/run.mjs`.
