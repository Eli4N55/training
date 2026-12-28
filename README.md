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
| `erklaerung.js` | Ausführung, häufige Fehler und Atmung |
| `posen.js`, `figur.js` | Bewegungen und Geräte der 3D-Figur, Zeichner |
| `mensch.js`, `mensch-*.bin`, `mensch-*.webp` | Körpermodell für „Körperfett schätzen“: Zeichner, gerechnete Formen, Haut und Kleidung |
| `steigerung.js` | Wochenphasen, Gewichtsschritte und Vorschläge für Gewicht und Wiederholungen |
| `momentum.js` | Volumen, Progression und Körpergewicht von 0 bis 100 |
| `kalorien.js` | Verbrauch, Ziele, Phasenwechsel und Wochen-Check-in |
| `aktiv.js` | Aktivitäten, Cardio und Serien am Stück |
| `planer.js` | Trainingsplan nach Wunsch |
| `befinden.js` | Befinden und Muskelkater vor dem Training |
| `pause.js` | Urlaub, Pause, Krankheit und der Wiedereinstieg danach |
| `naehrwerte.js` | Richtwerte für Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren |
| `suppl.js` | Supplemente zum Abhaken, mit Mengen, Hinweisen und Quellen |
| `vorlagen.js` | Startplan, häufige Lebensmittel, Mahlzeiten für den Essensplan |
| `coach.js` | Texte für Claude |
| `style.css` | Aussehen |

Nach jeder Änderung in `sw.js` die `VERSION` hochzählen, zum Beispiel auf `training-2.3.1`. Erst dann holt sich das Handy die neuen Dateien und zeigt „Eine neue Version ist da“. Die Einträge bleiben dabei erhalten.

## So rechnet die App

- **Vorschläge:** Wiederholungen plus Reserve ergeben, wie viel bis zum Muskelversagen möglich war. Mit der Formel von Epley rechnet die App das auf andere Gewichte um. Ist der Wiederholungsbereich geschafft, kommt der nächste Gewichtsschritt des Geräts. Ist der Schritt zu groß oder der Stack voll, steigen stattdessen die Wiederholungen.
- **Aufwärmen:** vor der ersten Übung für einen Muskel zwei leichte Sätze mit etwa 40 und 80 % vom Trainingsgewicht. Das ist nur ein Hinweis und wird nicht gespeichert.
- **Wochenphasen:** sechs Wochen im Kreis. Vier Wochen Aufbau mit sinkender Reserve, eine Peak Week, ein Deload.
- **Momentum:** Sätze der letzten sieben Tage gegen den Plan, Kraftentwicklung über sechs Wochen, Gewichtstrend gegen das Ziel.
- **Kalorien:** Der Startwert kommt aus Größe, Gewicht, Alter, Schritten und Trainings oder aus einem Ziel, das man von Hand einträgt. Danach zählt der Verbrauch aus gegessenen Kalorien und Gewichtstrend, höchstens 150 kcal Änderung pro Woche. Unter 18 plant die App kein Defizit.
- **Flammen:** Beim Essen zählt jeder Tag mit einem Eintrag, auch wenn es über dem Ziel liegt. Beim Training zählt jedes fertige Training. Die Flamme geht erst aus, wenn eine Woche mit weniger Trainings als geplant zu Ende ist. Urlaub, Pause und Krankheit lassen beide Flammen stehen.
- **Nach einer Pause:** bis sechs Tage normal weiter, bis zwei Wochen mindestens zwei Wiederholungen in Reserve, danach erst leicht und dann neu ab Woche 1. Nach einer Krankheit wartet die App auf beschwerdefreie Tage. Das Warten ist belegt, die genauen Anteile für Sätze und Gewicht sind abgeleitet.
- **Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren:** Fehlt eine Angabe auf dem Produkt, zählt sie nicht als null. Die App zeigt dann, dass etwas fehlt.

Das sind Richtwerte für gesunde Trainierende und kein ärztlicher Rat.

## Daten sichern

In der App unter **Einstellungen > Sicherung speichern**. Die Datei enthält alle Trainings, Mahlzeiten und Gewichte und lässt sich dort auch wieder einspielen. Sie gehört nicht in dieses öffentliche Repository.

## Quellen

- Lebensmittelliste: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.
- Barcodes und Marken: [Open Food Facts](https://de.openfoodfacts.org), Lizenz [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Barcode-Leser: zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). Schrift: Saira Semi Condensed (SIL OFL 1.1). Die Lizenztexte stehen in `LIZENZEN.txt`.
- Deload: [Rogerson und andere 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666), [Coleman und andere 2024](https://doi.org/10.7717/peerj.16777). Sinkende Reserve: [Martikainen und andere 2025](https://doi.org/10.1007/s42978-025-00338-8). Aufwärmen: [Iversen und andere 2021](https://doi.org/10.1007/s40279-021-01490-1), [Ribeiro und andere 2021](https://doi.org/10.31083/jomh.2021.069). Mehr Wiederholungen statt mehr Gewicht: [Plotkin und andere 2022](https://doi.org/10.7717/peerj.14142).
- Nach Krankheit und Pause: [Deutsche Herzstiftung 2023](https://idw-online.de/de/news810199), [IOC-Konsens 2022](https://bjsm.bmj.com/content/56/19/1066.info), [CSCCa und NSCA 2019](https://nsca.com/about-us/position-statements/safe-return-to-training). Alle Quellen stehen in `pause.js`.
- Richtwerte beim Essen: Deutsche Gesellschaft für Ernährung, Weltgesundheitsorganisation, EFSA und EU-Verordnung 1169/2011. Die Links stehen in `naehrwerte.js`.
- Supplemente: Bundesinstitut für Risikobewertung, Deutsche Gesellschaft für Ernährung, EU-Verordnung 432/2012 und ISSN. Die Links stehen in `suppl.js`.
- Körpermodell: MakeHuman, freigegeben unter CC0 1.0.
- Die Figur bei den Übungen und die Übungstexte sind für diese App entstanden.

Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.
