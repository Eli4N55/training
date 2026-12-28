# Training

Trainingsplan, Logbuch für die Geräte und Ernährungstagebuch als Web-App fürs iPhone. Sie läuft offline, und alle Einträge bleiben auf dem Gerät.

## Einrichten

1. Ein öffentliches Repository mit dem Namen `training` anlegen und alle Dateien direkt hineinladen, ohne Unterordner.
2. Unter **Settings > Pages** bei *Source* „Deploy from a branch“ wählen, darunter `main` und `/ (root)`, dann **Save**.
3. Nach ein paar Minuten ist die App unter `https://DEIN-NAME.github.io/training/` erreichbar.
4. Die Adresse auf dem iPhone in Safari öffnen, auf **Teilen** tippen und **Zum Home-Bildschirm** wählen.

Die App immer über das Symbol auf dem Home-Bildschirm öffnen. Safari und das Symbol speichern ihre Daten getrennt.

## Etwas ändern

| Datei | Inhalt |
| --- | --- |
| `uebungen.js` | Geräte und Übungen |
| `vorlagen.js` | Startplan, häufige Lebensmittel, Mahlzeiten für den Essensplan |
| `coach.js` | Texte für Claude |
| `style.css` | Aussehen |

Nach jeder Änderung in `sw.js` die `VERSION` hochzählen, zum Beispiel auf `training-1.0.1`. Erst dann holt sich das Handy die neuen Dateien und zeigt „Eine neue Version ist da“. Die Einträge bleiben dabei erhalten.

## Daten sichern

In der App unter **Einstellungen > Sicherung speichern**. Die Datei enthält alle Trainings, Mahlzeiten und Gewichte und lässt sich dort auch wieder einspielen. Sie gehört nicht in dieses öffentliche Repository.

## Quellen

- Lebensmittelliste: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.
- Barcodes und Marken: [Open Food Facts](https://de.openfoodfacts.org), Lizenz [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Barcode-Leser: zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). Schrift: Saira Semi Condensed (SIL OFL 1.1). Die Lizenztexte stehen in `LIZENZEN.txt`.

Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.
