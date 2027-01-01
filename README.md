# Training

Trainingsplan, Logbuch für die Geräte und Ernährungstagebuch als Web-App fürs Handy, für iPhone und Android. Sie läuft offline, und alle Einträge bleiben auf dem Gerät.

## Einrichten

1. Ein öffentliches Repository mit dem Namen `training` anlegen und alle Dateien direkt hineinladen, ohne Unterordner.
2. Unter **Settings > Pages** bei *Source* „Deploy from a branch“ wählen, darunter `main` und `/ (root)`, dann **Save**.
3. Nach ein paar Minuten ist die App unter `https://DEIN-NAME.github.io/training/` erreichbar.
4. iPhone: Die Adresse in Safari öffnen, auf **Teilen** tippen und **Zum Home-Bildschirm** wählen. Android: Die Adresse in Chrome öffnen, im Menü auf **App installieren** oder **Zum Startbildschirm** tippen.

Die App immer über das Symbol auf dem Home-Bildschirm öffnen. Auf dem iPhone speichern Safari und das Symbol ihre Daten getrennt.

## Etwas ändern

| Datei | Inhalt |
| --- | --- |
| `app.js` | Start, Leiste unten und was beim Tippen passiert |
| `zustand.js` | Gemeinsamer Zustand: S wird gespeichert, V gilt nur für die Anzeige. Dazu kleine Helfer, die alle Seiten brauchen |
| `daten.js` | Speichern und Laden, Standorte, Übungen finden, Meldungen und Rückfragen |
| `bausteine.js` | Bausteine für alle Seiten: Zeilen, Felder, Balken, Bilder und die 3D-Figur |
| `vorschlag.js` | Was heute dran ist: Wochenphase, Plan für ein Training, Vorschläge und Dauer. Gerechnet wird in steigerung.js und dauer.js |
| `tageswerte.js` | Werte für einen Tag: gegessen, Ziel, Aktivitäten, Serien und Momentum |
| `zeichnen.js` | Baut die Seite und die Blätter auf, öffnet und schließt sie |
| `seite-koerper.js` | Gewicht, Körperfett, Aktivitäten und Etappen auf dem Weg zum Wunschgewicht |
| `seite-jung.js` | Ansichten unter 18 Jahren. Die Regeln stehen in jung.js |
| `seite-kalorien.js` | Kalorienziel, Verbrauch und Wochen-Check-in. Gerechnet wird in kalorien.js |
| `lebensmittel.js` | Lebensmittel suchen, scannen und mit Menge eintragen |
| `seite-essen.js` | Essen: Tagebuch, Essensplan, Monat und Jahr |
| `seite-suppl.js` | Supplemente zum Abhaken. Mengen und Hinweise stehen in suppl.js |
| `seite-coach.js` | Coach: der Text für die KI. Die Textbausteine stehen in coach.js |
| `seite-rezepte.js` | Rezepte, eigene Zeiten für Mahlzeiten und auswärts essen |
| `einfuegen.js` | Antwort der KI: eingefügten Text prüfen, zeigen und übernehmen |
| `seite-geraete.js` | Geräte und Übungen, Standorte und Training ohne Geräte |
| `seite-planer.js` | Fragen vor dem neuen Plan, Zeitlimit und Training kürzen. Gerechnet wird in planer.js |
| `pausenuhr.js` | Satzpause, Uhr für Übungen auf Zeit, Töne und die feste Leiste unten im Training |
| `seite-plan.js` | Plan: Kalender, Wochenplan und Zyklus |
| `hantel.js` | Hantel auf der Startseite: Woche und Training wählen, verschieben, vorab ändern |
| `seite-auszeit.js` | Urlaub, Pause und Krankheit. Gerechnet wird in pause.js |
| `seite-verlauf.js` | Verlauf: Momentum, Kraft, Gewicht, Essen, Cardio und der Rückblick |
| `seite-krafttest.js` | Krafttest im laufenden Training. Gerechnet wird in krafttest.js |
| `seite-satz.js` | Ein Satz im laufenden Training: Anzeige, Gewicht, Wiederholungen und Reserve ändern |
| `wischleisten.js` | Wischen auf der Seite: Übungen zur Seite, Woche und Monat weiter. Die Bewegung selbst steht in wischen.js |
| `seite-uebung.js` | Eine Übung im laufenden Training, allein oder in der Liste, auch als Supersatz |
| `seite-training.js` | Laufendes Training: Übersicht, starten, abhaken und weitergehen |
| `seite-abschluss.js` | Training beenden, Zusammenfassung, Bild zum Teilen und gespeicherte Trainings ändern |
| `seite-wechsel.js` | Übung wechseln, verschieben und als Supersatz verbinden |
| `seite-heute.js` | Heute: Startseite mit Tipps und Hinweisen |
| `seite-einstellungen.js` | Einstellungen, Version, Sicherung speichern und einspielen |
| `uebungen.js` | Geräte und Übungen |
| `erklaerung.js` | Ausführung, häufige Fehler und Atmung |
| `posen.js`, `figur.js` | Bewegungen und Geräte der 3D-Figur, Zeichner |
| `mensch.js`, `mensch-*.bin`, `mensch-*.webp` | Körpermodell für „Körperfett schätzen“: Zeichner, gerechnete Formen, Haut und Kleidung |
| `steigerung.js` | Wochenphasen, Gewichtsschritte und Vorschläge für Gewicht und Wiederholungen |
| `krafttest.js` | Krafttest für neue Geräte: in höchstens vier kurzen Sätzen zum Startgewicht |
| `momentum.js` | Volumen, Progression und Körpergewicht von 0 bis 100 |
| `kalorien.js` | Verbrauch, Ziele, Phasenwechsel und Wochen-Check-in |
| `etappen.js` | Etappenziele auf dem Weg zum Wunschgewicht |
| `jung.js` | Eigene Regeln unter 18 Jahren |
| `auswaerts.js` | Auswärts essen schätzen, mit und ohne KI |
| `aktiv.js` | Aktivitäten, Cardio und Serien am Stück |
| `planer.js` | Trainingsplan nach Wunsch, auch mit Zeitlimit und ohne Geräte |
| `dauer.js` | Wie lange ein Training dauert, eigenes Tempo |
| `ablauf.js` | Reihenfolge von Satz, Pause und nächster Übung im laufenden Training |
| `supersatz.js`, `wischen.js` | Zwei Übungen im Wechsel, Wischen nach links und rechts |
| `ersatz.js` | Welche Übung eine andere ersetzen kann |
| `stoppuhr.js` | Uhr für Übungen auf Zeit, zum Beispiel Plank |
| `koerper.js` | Muskelfigur nach dem Training und im Verlauf |
| `teilbild.js` | Training als Bild zum Teilen (nur Muskeln oder mit Übungen), gezeichnet auf dem Gerät |
| `standort.js` | Mehrere Standorte: Gewichte, Vergleich und Ersatz je Studio |
| `rueckblick.js` | Rückblick nach jeder Runde: Rechnung und Seiten |
| `befinden.js` | Befinden und Muskelkater vor dem Training |
| `pause.js` | Urlaub, Pause, Krankheit und der Wiedereinstieg danach |
| `naehrwerte.js` | Richtwerte für Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren |
| `mahlzeit.js` | Zeiten für Mahlzeiten, Rezepte mit Portionen, Vorschläge für den Rest des Tages |
| `suppl.js` | Supplemente zum Abhaken, mit Mengen, Hinweisen und Quellen |
| `freunde.js`, `seite-freunde.js` | Freunde: was geteilt wird, Code und Prüfung, Ansicht |
| `abgleich.js` | Freunde von selbst aktualisieren: wann gesendet und geholt wird |
| `kaertchen.js` | Freunde: das Kärtchen mit Bild, Name und QR-Code, zum Zeigen und Verschicken |
| `postfach.js`, `server/worker.js` | Freunde von selbst aktualisieren: Verschlüsselung auf dem Handy und der kleine Server dazu |
| `qr.js` | Zeichnet den QR-Code |
| `wrangler.jsonc` | Einstellungen für Cloudflare: baut aus `server/worker.js` den Server für Freunde, sobald `main` sich ändert |
| `vorlagen.js` | Startplan, häufige Lebensmittel, Mahlzeiten für den Essensplan |
| `coach.js` | Texte für die KI |
| `style.css` | Aussehen |

Nach jeder Änderung die `VERSION` an zwei Stellen hochzählen: in `app.js` und in `sw.js`, zum Beispiel auf `2.9.1` und `training-2.9.1`. Erst dann holt sich das Handy die neuen Dateien und zeigt „Eine neue Version ist da“. Die Einträge bleiben dabei erhalten.

## So rechnet die App

- **Vorschläge:** Wiederholungen plus Reserve ergeben, wie viel bis zum Muskelversagen möglich war. Mit der Formel von Epley rechnet die App das auf andere Gewichte um. Ist der Wiederholungsbereich geschafft, kommt der nächste Gewichtsschritt des Geräts. Ist der Schritt zu groß oder der Stack voll, steigen stattdessen die Wiederholungen.
- **Sätze:** Gewicht, Wiederholungen und Reserve lassen sich vor und nach dem Abhaken ändern. Das Gewicht geht in den Schritten des Geräts.
- **Zeit:** Die Dauer kommt aus Sätzen, Pausen, Aufwärmen und Wegen und passt sich nach drei Trainings dem eigenen Tempo an. Mit einem Zeitlimit nimmt der Planer erst Supersätze (nur wenn gewünscht), dann weniger Sätze bei Muskeln ohne Schwerpunkt und zuletzt etwas kürzere Pausen. Reicht es trotzdem nicht, sagt er, was zu kurz kommt.
- **Aufwärmen:** vor der ersten Übung für einen Muskel zwei leichte Sätze mit etwa 40 und 80 % vom Trainingsgewicht. Das ist nur ein Hinweis und wird nicht gespeichert.
- **Wochenphasen:** sechs Wochen im Kreis. Drei normale Wochen mit zwei Wiederholungen in Reserve, eine Woche Overreaching mit einer, eine Peak Week mit keiner, ein Deload mit weniger Sätzen, gleichem Gewicht und zwei in Reserve. Alle Zahlen lassen sich ändern.
- **Rückblick:** Nach dem Deload meldet sich die App einmal mit einem Rückblick auf die Runde: geschaffte Trainings, Kraft, bewegtes Gewicht, Eiweiß. Danach lassen sich Ziel und Übungen, die nicht vorankamen, für die nächste Runde ändern. Von allein ändert sich nichts.
- **Müde Trainings:** Mit mehr Reserve geht es auch bei den Wiederholungen runter, und von Satz zu Satz nie rauf. Für Kurven, Bestwerte, Momentum und Rückblick zählt ein müdes Training nur, wenn man mindestens so stark war wie davor. Sätze, die die App streicht, fehlen im Momentum nicht.
- **Momentum:** Sätze der letzten sieben Tage gegen den Plan, Kraftentwicklung über sechs Wochen, Gewichtstrend gegen das Ziel. Nach einem Wechsel der Phase beginnt der Gewichtstrend eine Woche später neu. Beim Abnehmen gibt gehaltene Kraft schon die volle Wertung. Geübte brauchen für Grün weniger Zuwachs als Neulinge.
- **Kalorien:** Der Startwert kommt aus Größe, Gewicht, Alter, Schritten und Trainings oder aus einem Ziel, das man von Hand einträgt. Beim Abnehmen sind es 20 % unter dem Verbrauch, höchstens 500 kcal, beim Aufbau 8 % darüber, am Anfang vom Training 10 %. Solange der Verbrauch nur geschätzt ist, rechnet die App beim Abnehmen und bei Rekomposition mit 5 % weniger. Danach zählt der Verbrauch aus gegessenen Kalorien und Gewichtstrend, höchstens 150 kcal Änderung pro Woche, mehr nur, wenn das Ziel sonst unter der Untergrenze läge. Die erste Woche nach einem neuen Ziel oder dem Start mit Kreatin zählt beim Gewicht nicht, weil sich da vor allem Wasser ändert. Liegt ein Tag unter 65 % vom Üblichen, fragt die App nach. Fehlt etwas, zählt der Tag nicht. Vergangene Tage vergleicht die App immer mit dem Ziel, das damals galt. Wer keine großen Reserven am Körper hat, bekommt eine höhere Untergrenze. Ab 65 schlägt die App Abnehmen erst bei starkem Übergewicht vor, in Schwangerschaft und Stillzeit gar nicht.
- **Unter 18:** kein Defizit und kein Kalorienziel ohne Größe und Gewicht, keine Körperfettbereiche, keine Mengen bei Supplementen, immer mindestens eine Wiederholung in Reserve. Unter 16 gibt es einen leichteren Plan und statt Kalorien Eiweiß, Gemüse und Obst.
- **Laufendes Training:** Es steht immer nur eine Übung da, alles an einem festen Platz. Nach unten wischen zeigt die Liste. Eine ausgelassene Übung kommt gleich nach der Ersatzübung wieder dran.
- **Freunde:** Geteilt wird nur, was im eigenen Code steht: die Trainings der letzten fünf Wochen, wie viele am Stück und insgesamt, auf Wunsch das letzte Training und die besten Sätze. Nie Körpergewicht, Essen, Krankheit, Muskelkater, Befinden oder Notizen. War jemand krank oder im Urlaub, steht in der Woche nur, was geplant war, ohne Grund. Der Code geht als QR-Code oder Link von Handy zu Handy. Der Teil hinter dem # erreicht den Server nie. Alles von außen wird in `freunde.js` geprüft und gekappt. Die Liste ist nach dem Alphabet sortiert und mit Absicht keine Rangliste. Emoji und Farbe stehen im Code. Verschickt wird ein Kärtchen, links Bild und Name, rechts der QR-Code, dazu der Link als Text.
- **Freunde, von selbst aktualisieren:** Nur an, wenn in `index.html` bei `connect-src` eine Serveradresse steht. Jeder hat ein Fach mit seinem neuesten Stand und auf Wunsch dem Profilbild, höchstens 12 KB. Das Handy verschlüsselt mit AES-GCM. Der Schlüssel steht nur im Code für Freunde. Der Server sieht Fachnummer, Größe, Zeitpunkt und wie bei jeder Internetseite die IP-Adresse. Wer den Code hat, kann mitlesen, bis man „Alle Freunde trennen“ wählt. Schreiben und Löschen geht nur mit dem Geheimnis, aus dem die Fachnummer gebildet ist. Gesendet wird nur, wenn sich etwas geändert hat, geholt nur, solange „Freunde“ offen ist, und je Freund höchstens alle fünf Minuten. Nach 120 Tagen ohne Änderung verschwindet ein Fach von allein. Eine Sicherungsdatei enthält auch Geheimnis und Schlüssel, darum nicht weitergeben.
- **Freunde, ein Scan reicht:** Wer einen Code annimmt, wirft seinen eigenen in einen von acht Briefkästen des anderen, das sind gewöhnliche Fächer auf demselben Server. Nummer und Geheimnis folgen aus dem Schlüssel im Code. Der Brief ist zusätzlich mit dem öffentlichen Schlüssel des Empfängers verschlossen (ECDH P-256), damit Freunde die Codes untereinander nicht mitlesen. Nachgesehen wird nur, solange „Freunde“ offen ist, bei geöffnetem „Mein Code“ alle 15 Sekunden. Hat ein bekannter Freund auf einmal einen anderen Code, fragt die App nach. Beide brauchen „Automatisch teilen“.
- **Bizeps:** Einer pro Training, ein zweiter Tipp nimmt ihn zurück. Er reist im eigenen Päckchen mit, als acht Bytes aus dem Schlüssel des Freundes und der Zahl seiner Trainings. Damit erkennt ihn nur, wer den Code dieses Freundes hat. Auch hier nur Namen, keine Zahlen und keine Rangliste.
- **Aussehen:** Seit Version 3 sieht die App aus wie eine gewohnte iPhone-App, oben mit der Hantel der Woche. Es gibt acht Farben, und jede steht für die ganze App in Abstufungen: `--ac` füllt Flächen, `--act` ist die Schrift darauf, `--ac2` ist Schrift und Linie auf dem Grund, `--ro`, `--ru` und `--rg` sind kräftig, hell und dunkel (Oberkörper, Unterkörper, ganzer Körper, auch Eiweiß, Kohlenhydrate, Fett), `--m1` bis `--m4` färben das Körperbild. Die alten Namen wie `--gruen` zeigen auf diese Töne. Nur `--rot2` bleibt rot, für Löschen, Fehler und Minus. Immer gleich bleiben: Essensflamme und Essensringe grün (`--eg`), Trainingsflamme orange (`--fl1` bis `--fl4`). Ebenso Haken und „geschafft“ grün (`--ok`), Minus rot, neuer Bestwert gold (`--stern`), Urlaub gelb, krank rot. Die Leiste hat mit Absicht keine Unschärfe, die kostet beim Scrollen viel Akku.
- **Gesamtzeit:** Im Training läuft oben die Zeit seit dem Start mit. Sie tickt nur, solange man sie sieht. Sie steht auch beim Beenden, in der Zusammenfassung, auf dem Bild zum Teilen und im Rückblick nach sechs Wochen.
- **Rückblick nach sechs Wochen:** Er hat mit Absicht eigene sanfte Farben, je Seite einen (`--g1` nach `--g2`), egal welche Farbe in der App gewählt ist.
- **Übungen ansehen und ändern:** Auf „Heute“ steht nur eine kleine Zeile. Sie öffnet Plan, Training. Dort liegt oben das nächste Training mit der ganzen Liste und „Ändern“.
- **Flammen:** Sie stehen oben neben den Einstellungen, die fürs Training auf „Heute“, die fürs Essen auf „Essen“. Antippen erklärt sie. Beim Essen zählt jeder Tag mit einem Eintrag, auch wenn es über dem Ziel liegt. Beim Training zählt jedes fertige Training. Die Flamme geht erst aus, wenn eine Woche mit weniger Trainings als geplant zu Ende ist. Urlaub, Pause und Krankheit lassen beide Flammen stehen. Beim Training schützt schon ein einziger Tag davon die ganze Woche.
- **Nach einer Pause:** bis sechs Tage normal weiter, bis zwei Wochen mindestens zwei Wiederholungen in Reserve, danach erst leicht und dann neu ab Woche 1. Nach einer Krankheit wartet die App auf beschwerdefreie Tage. Das Warten ist belegt, die genauen Anteile für Sätze und Gewicht sind abgeleitet.
- **Zucker, Ballaststoffe, Salz und gesättigte Fettsäuren:** Die Zucker-Grenze (10 % der Kalorien, höchstens 50 g) meint freien Zucker. Pures Obst, Gemüse und Milchprodukte ohne Zusatz zählen nicht mit, bei Marken ist das geschätzt. Fehlt eine Angabe auf dem Produkt, zählt sie nicht als null. Die App zeigt dann, dass etwas fehlt.

Das sind Richtwerte für gesunde Trainierende und kein ärztlicher Rat.

## Daten sichern

In der App unter **Einstellungen > Sicherung speichern**. Die Datei enthält alle Trainings, Mahlzeiten und Gewichte und lässt sich dort auch wieder einspielen. Sie gehört nicht in dieses öffentliche Repository.

## Quellen

- Lebensmittelliste: Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0). Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de). Die Werte sind gerundet und auf wenige Nährstoffe gekürzt.
- Barcodes und Marken: [Open Food Facts](https://de.openfoodfacts.org), Lizenz [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Barcode-Leser: zxing-wasm (MIT) mit ZXing-C++ (Apache 2.0). Schrift: Saira Semi Condensed (SIL OFL 1.1). Die Lizenztexte stehen in `LIZENZEN.txt`.
- Deload: [Rogerson und andere 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10948666), [Coleman und andere 2024](https://doi.org/10.7717/peerj.16777). Nicht bis zum Muskelversagen: [American College of Sports Medicine 2026](https://acsm.org/resistance-training-guidelines-update-2026/). Aufwärmen: [Iversen und andere 2021](https://doi.org/10.1007/s40279-021-01490-1), [Ribeiro und andere 2021](https://doi.org/10.31083/jomh.2021.069). Mehr Wiederholungen statt mehr Gewicht: [Plotkin und andere 2022](https://doi.org/10.7717/peerj.14142).
- Supersätze und Zeit: [Iversen und andere 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772), [Übersicht von 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12011898). Ohne Geräte: [Lopez und andere 2021](https://pubmed.ncbi.nlm.nih.gov/33433148/).
- Frauen, Ältere, Schwangerschaft: [Refalo und andere 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11869894/), [Colenso-Semple und andere 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10076834/), IOC-Konsens 2023, ESPEN 2022, Deutsche Gesellschaft für Ernährung 2015. Kinder und Jugendliche: NSCA 2009, Amerikanische Akademie für Kinderheilkunde 2016 und 2020, [Desbrow und andere 2014](https://pubmed.ncbi.nlm.nih.gov/24668620/). Alle Quellen stehen in der App unter „Datenquellen“.
- Nach Krankheit und Pause: [Deutsche Herzstiftung 2023](https://idw-online.de/de/news810199), [IOC-Konsens 2022](https://bjsm.bmj.com/content/56/19/1066.info), [CSCCa und NSCA 2019](https://nsca.com/about-us/position-statements/safe-return-to-training). Alle Quellen stehen in `pause.js`.
- Richtwerte beim Essen: Deutsche Gesellschaft für Ernährung, Weltgesundheitsorganisation, EFSA und EU-Verordnung 1169/2011. Die Links stehen in `naehrwerte.js`.
- Supplemente: Bundesinstitut für Risikobewertung, Deutsche Gesellschaft für Ernährung, EU-Verordnung 432/2012 und ISSN. Die Links stehen in `suppl.js`.
- Körpermodell: MakeHuman, freigegeben unter CC0 1.0.
- Die Figur bei den Übungen, die Muskelfigur und die Übungstexte sind für diese App entstanden.

Die Geräteliste ist von Hand zusammengestellt und keine offizielle Liste eines Studios.
