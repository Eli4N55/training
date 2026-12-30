// Geräte und Übungen für das Logbuch.
// Übliche Auswahl eines Studios: Hammer Strength, Freihanteln, klassische Geräte, Kabelzüge und Cardio.
// In der App lassen sich Geräte ausblenden und ergänzen.

export const MUSKELN = {
  br: ['Brust', 'o'], la: ['Latissimus', 'o'], or: ['Oberer Rücken', 'o'],
  sv: ['Schulter vorn', 'o'], ss: ['Schulter seitlich', 'o'], sh: ['Schulter hinten', 'o'],
  bi: ['Bizeps', 'o'], tr: ['Trizeps', 'o'], ua: ['Unterarme', 'o'],
  ba: ['Bauch', 'r'], ur: ['Unterer Rücken', 'r'],
  qu: ['Quadrizeps', 'u'], bb: ['Beinbeuger', 'u'], ge: ['Gesäß', 'u'],
  ad: ['Adduktoren', 'u'], ab: ['Abduktoren', 'u'], wa: ['Waden', 'u'],
};
export const REGIONEN = { o: 'Oberkörper', r: 'Rumpf', u: 'Unterkörper' };

export const GRUPPEN = {
  hs: 'Hammer Strength', ma: 'Maschine', ka: 'Kabelzug', mp: 'Multipresse',
  lh: 'Langhantel', kh: 'Kurzhantel', kg: 'Körpergewicht', ca: 'Cardio', ei: 'Eigene',
};

// art: wie das Gewicht gemeint ist
export const ARTEN = {
  ges: { kg: 'kg', text: 'Gewicht am Gerät' },
  seite: { kg: 'kg je Seite', text: 'Scheiben je Seite' },
  hantel: { kg: 'kg je Hantel', text: 'Gewicht einer Hantel' },
  stange: { kg: 'kg mit Stange', text: 'Gesamt mit 20-kg-Stange', stange: 20 },
  sz: { kg: 'kg mit Stange', text: 'Gesamt mit 10-kg-SZ-Stange', stange: 10 },
  zusatz: { kg: 'kg Zusatz', text: 'Zusatzgewicht, 0 ist nur der Körper' },
  hilfe: { kg: 'kg Hilfe', text: 'Unterstützung: weniger ist schwerer' },
  zeit: { kg: 'kg Zusatz', text: 'Gehalten in Sekunden', wdh: 'Sek.' },
  cardio: { kg: 'km', text: 'Dauer und Strecke', wdh: 'Min.' },
};

// id | Name | Gruppe | Hauptmuskeln | Nebenmuskeln | art | Schritt kg | von-bis | Pause s | Hinweis
const T = `
hs-brust|Brustpresse|hs|br|tr sv|seite|2.5|6-10|150|Griffe auf Höhe der unteren Brust. Schulterblätter nach hinten unten, langsam zurücklassen.
hs-schraeg|Schrägbrustpresse|hs|br|sv tr|seite|2.5|6-10|150|Griffe auf Höhe der oberen Brust. Der Rücken bleibt am Polster.
hs-negativ|Negativ-Brustpresse|hs|br|tr|seite|2.5|8-12|120|Leicht nach unten drücken, Ellenbogen nah am Körper führen.
hs-breit|Wide Chest Press|hs|br|tr sv|seite|2.5|8-12|120|Breiter Griff, unten kurz in der Dehnung bleiben.
hs-schulter|Schulterpresse|hs|sv|ss tr|seite|2.5|8-12|120|Griffe starten etwa auf Höhe der Ohren. Kein Hohlkreuz.
hs-lat|Latzug vorn|hs|la|bi or|seite|2.5|8-12|120|Ellenbogen nach unten Richtung Hüfte ziehen, oben ganz strecken.
hs-highrow|High Row|hs|la or|bi sh|seite|2.5|8-12|120|Schräg von oben zum unteren Brustkorb ziehen, Brust ans Polster.
hs-lowrow|Low Row|hs|or la|bi sh|seite|2.5|8-12|120|Von unten nach hinten ziehen, Schulterblätter am Ende zusammen.
hs-rudern|Rudern sitzend|hs|or la|bi sh|seite|2.5|8-12|120|Brust bleibt am Polster. Arme vorn ganz lang lassen.
hs-tbar|T-Bar-Rudern mit Brustpolster|hs|or la|bi sh|seite|2.5|8-12|120|Brust fest aufs Polster, ohne Schwung ziehen.
hs-dips|Dip-Maschine|hs|tr|br sv|seite|2.5|8-12|90|Schultern unten halten, Ellenbogen nach hinten.
hs-shrug|Shrug-Maschine|hs|or|ua|seite|5|10-15|90|Schultern gerade hochziehen, oben eine Sekunde halten.
hs-presse|Beinpresse 45°|hs|qu ge|ad|seite|5|8-12|150|Füße schulterbreit. Nur so tief, wie der untere Rücken am Polster bleibt.
hs-hack|Hackenschmidt-Kniebeuge|hs|qu|ge|seite|2.5|6-10|150|Ferse bleibt auf der Platte, Knie zeigen in Richtung der Zehen.
hs-vsquat|V-Squat|hs|qu ge|ad|seite|2.5|8-12|150|Rücken am Polster, unten nicht abfedern.
hs-belt|Belt Squat|hs|qu ge|ad|seite|2.5|8-12|150|Der Gurt sitzt tief auf der Hüfte, Oberkörper aufrecht.
hs-beuger|Beinbeuger kniend, einbeinig|hs|bb||seite|2.5|8-12|90|Hüfte bleibt unten, die Ferse Richtung Gesäß ziehen.
hs-wade|Wadenheben sitzend|hs|wa||seite|2.5|10-15|75|Unten zwei Sekunden dehnen, oben kurz halten.
hs-glute|Hip-Thrust-Maschine|hs|ge|bb|seite|5|8-12|120|Oben Hüfte ganz strecken, Rippen unten lassen.

ma-brust|Brustpresse|ma|br|tr sv|ges|2.5|8-12|120|Sitz so hoch, dass die Griffe auf Höhe der unteren Brust liegen.
ma-schraeg|Schrägbrustpresse|ma|br|sv tr|ges|2.5|8-12|120|Griffe auf Höhe der oberen Brust, Schultern unten lassen.
ma-negativ|Negativ-Brustpresse|ma|br|tr|ges|2.5|8-12|120|Leicht nach unten drücken, Ellenbogen nah am Körper führen.
ma-butterfly|Butterfly|ma|br|sv|ges|2.5|10-15|90|Arme leicht gebeugt, vorn kurz zusammendrücken.
ma-inner|Inner Chest Press|ma|br|tr|ges|2.5|10-15|90|Beim Drücken die Griffe zur Mitte führen.
ma-reverse|Butterfly Reverse|ma|sh|or|ges|2.5|12-15|75|Brust ans Polster, Arme auf Schulterhöhe nach außen führen.
ma-schulter|Schulterpresse|ma|sv|ss tr|ges|2.5|8-12|120|Sitz so, dass die Griffe etwa auf Höhe der Ohren starten.
ma-seit|Seithebe-Maschine|ma|ss||ges|2.5|12-15|75|Ellenbogen führen die Bewegung, Schultern nicht hochziehen.
ma-lat|Latzug breit|ma|la|bi or|ges|2.5|8-12|120|Zur oberen Brust ziehen, Oberkörper nur leicht nach hinten.
ma-lateng|Latzug eng, neutraler Griff|ma|la|bi or|ges|2.5|8-12|120|Ellenbogen nah am Körper nach unten ziehen.
ma-rudern|Rudermaschine|ma|or la|bi sh|ges|2.5|8-12|120|Brust am Polster, Schulterblätter am Ende zusammenziehen.
ma-klimm|Klimmzug mit Hilfe|ma|la|bi or|hilfe|5|6-12|120|Unten Arme ganz strecken. Mit der Zeit weniger Hilfe einstellen.
ma-dips|Dips mit Hilfe|ma|tr br|sv|hilfe|5|6-12|120|Bis etwa 90 Grad im Ellenbogen, Schultern unten halten.
ma-pullover|Pullover-Maschine|ma|la|tr|ges|2.5|10-15|90|Mit den Ellenbogen drücken, Rücken bleibt am Polster.
ma-bizeps|Bizepsmaschine|ma|bi|ua|ges|2.5|10-12|75|Oberarme liegen fest auf, unten nicht ganz fallen lassen.
ma-bidual|Duale Bizepsmaschine|ma|bi|ua|ges|2.5|10-12|75|Beide Seiten gleich weit beugen, ohne Schwung.
ma-scott|Scott-Curl-Maschine|ma|bi|ua|ges|2.5|10-12|75|Achseln auf die Polsterkante, langsam ablassen.
ma-trizeps|Trizepsmaschine|ma|tr||ges|2.5|10-12|75|Ellenbogen bleiben auf der Höhe des Drehpunkts.
ma-dippresse|Dip-Presse sitzend|ma|tr|br|ges|5|8-12|90|Rücken anlehnen, Ellenbogen nach hinten führen.
ma-bauch|Bauchmaschine|ma|ba||ges|2.5|10-15|60|Den Rücken einrollen, nicht mit den Armen ziehen.
ma-dreh|Rumpfdreh-Maschine|ma|ba||ges|2.5|12-15|60|Langsam drehen, das Becken bleibt still.
ma-strecker|Rückenstrecker-Maschine|ma|ur|ge|ges|5|10-15|90|Wirbel für Wirbel aufrichten, oben nicht überstrecken.
ma-presse|Beinpresse sitzend|ma|qu ge|ad|ges|5|8-12|120|Füße mittig, Knie nicht nach innen fallen lassen.
ma-beinstrecker|Beinstrecker|ma|qu||ges|2.5|10-15|90|Drehpunkt auf Kniehöhe. Oben eine Sekunde halten.
ma-beugersitz|Beinbeuger sitzend|ma|bb||ges|2.5|10-12|90|Oberschenkel fest unter dem Polster, langsam zurücklassen.
ma-beugerliegend|Beinbeuger liegend|ma|bb||ges|2.5|10-12|90|Hüfte bleibt auf dem Polster, Polster über der Ferse.
ma-abd|Abduktoren-Maschine|ma|ab|ge|ges|2.5|12-15|60|Aufrecht sitzen, langsam zurück zur Mitte.
ma-add|Adduktoren-Maschine|ma|ad||ges|2.5|12-15|60|Nur so weit öffnen, wie es ohne Ziehen geht.
ma-kick|Glute-Kickback-Maschine|ma|ge|bb|ges|2.5|10-15|75|Nach hinten schieben, ohne ins Hohlkreuz zu gehen.
ma-wadesteh|Wadenheben stehend|ma|wa||ges|5|10-15|75|Knie fast gestreckt, unten voll dehnen.
ma-wadesitz|Wadenheben sitzend|ma|wa||ges|2.5|10-15|75|Unten zwei Sekunden dehnen, oben kurz halten.
ma-glute|Hip-Thrust-Maschine|ma|ge|bb|ges|5|8-12|120|Oben Hüfte ganz strecken, Rippen unten lassen.
ma-wadepresse|Wadendrücken an der Beinpresse|ma|wa||ges|5|12-15|75|Nur die Fußballen auf der Platte, Sicherung eingerastet lassen.
ma-abdsteh|Abduktion stehend|ma|ab ge||ges|2.5|12-15|60|Aufrecht bleiben, das Bein seitlich nach außen führen.

ka-rudern|Rudern am Kabel, enger Griff|ka|or la|bi|ges|2.5|8-12|120|Zum Bauchnabel ziehen, Oberkörper ruhig halten.
ka-ruderbreit|Rudern am Kabel, breiter Griff|ka|or|sh la bi|ges|2.5|10-12|120|Zur unteren Brust ziehen, Ellenbogen nach außen.
ka-ruder1|Einarmiges Rudern am Kabel|ka|la or|bi|ges|2.5|10-12|90|Schulter vorn lang lassen, dann den Ellenbogen nach hinten.
ka-latarm|Latziehen mit gestreckten Armen|ka|la|tr|ges|2.5|10-15|90|Arme fast gestreckt, bis zu den Oberschenkeln drücken.
ka-lat1|Einarmiger Latzug|ka|la|bi|ges|2.5|10-12|90|Ellenbogen zur Hüfte ziehen, oben ganz strecken.
ka-cross|Kabelzug über Kreuz|ka|br|sv|ges|2.5|10-15|75|Von oben nach vorn unten führen, Arme leicht gebeugt.
ka-crossunten|Kabelzug von unten nach oben|ka|br sv||ges|2.5|10-15|75|Von der Hüfte zur Brustmitte führen.
ka-flys|Fliegende am Kabel|ka|br|sv|ges|2.5|10-15|75|Auf Brusthöhe zusammenführen, Dehnung langsam.
ka-seit|Seitheben am Kabel|ka|ss||ges|1.25|12-15|60|Kabel vor oder hinter dem Körper, bis Schulterhöhe.
ka-shrug|Shrugs am Kabel|ka|or|ua|ges|2.5|10-15|75|Schultern gerade hochziehen, oben eine Sekunde halten.
ka-face|Face Pulls|ka|sh or||ges|2.5|12-15|60|Seil zur Stirn ziehen, Hände am Ende neben die Ohren.
ka-revflys|Reverse Flys am Kabel|ka|sh|or|ges|1.25|12-15|60|Kabel über Kreuz greifen, Arme nach außen öffnen.
ka-curl|Bizepscurls am Kabel|ka|bi|ua|ges|2.5|10-12|75|Ellenbogen bleiben neben dem Körper.
ka-hammer|Hammercurls am Seil|ka|bi|ua|ges|2.5|10-12|75|Daumen zeigen nach oben, oben leicht auseinanderziehen.
ka-bayes|Curls hinter dem Körper|ka|bi|ua|ges|1.25|10-12|75|Mit dem Rücken zum Turm stehen, Arm hinten lang lassen.
ka-trizeps|Trizepsdrücken an der Stange|ka|tr||ges|2.5|10-12|75|Ellenbogen am Körper fixieren, ganz durchstrecken.
ka-seil|Trizepsdrücken am Seil|ka|tr||ges|2.5|10-12|75|Unten das Seil auseinanderziehen.
ka-ueberkopf|Trizepsstrecken über Kopf|ka|tr||ges|2.5|10-12|75|Ellenbogen zeigen nach vorn, tief dehnen.
ka-crunch|Kabel-Crunch kniend|ka|ba||ges|2.5|10-15|60|Rippen Richtung Becken einrollen, Hüfte bleibt stehen.
ka-pallof|Pallof Press|ka|ba||ges|2.5|10-12|60|Seitlich zum Kabel, Arme nach vorn strecken, nicht mitdrehen.
ka-kick|Kickback am Kabel|ka|ge|bb|ges|2.5|12-15|60|Fußschlaufe, Bein nach hinten führen, Rücken gerade.
ka-abd|Abduktion am Kabel|ka|ab|ge|ges|1.25|12-15|60|Bein seitlich nach außen, Oberkörper aufrecht.
ka-pull|Cable Pull Through|ka|ge bb||ges|2.5|10-15|75|Hüfte nach hinten schieben, dann kräftig strecken.

mp-bank|Bankdrücken|mp|br|tr sv|ges|2.5|6-10|150|Die Stange läuft zur unteren Brust.
mp-schraeg|Schrägbankdrücken|mp|br|sv tr|ges|2.5|8-12|120|Bank auf etwa 30 Grad, Stange zur oberen Brust.
mp-schulter|Schulterdrücken|mp|sv|ss tr|ges|2.5|8-12|120|Stange knapp vor dem Gesicht führen.
mp-knie|Kniebeuge|mp|qu ge|ad|ges|2.5|8-12|150|Füße etwas vor der Stange, Haken nach jedem Satz sichern.
mp-ausfall|Ausfallschritt|mp|qu ge|bb|ges|2.5|8-12|120|Das hintere Knie senkrecht nach unten senken.
mp-hip|Hip Thrust|mp|ge|bb|ges|5|8-12|120|Polster auf die Stange, oben kurz halten.
mp-wade|Wadenheben|mp|wa||ges|5|10-15|75|Auf einer Stufe stehen, unten voll dehnen.

lh-bank|Bankdrücken|lh|br|tr sv|stange|2.5|6-10|180|Schulterblätter zusammen, Füße fest am Boden.
lh-schraeg|Schrägbankdrücken|lh|br|sv tr|stange|2.5|6-10|150|Bank auf etwa 30 Grad.
lh-schulter|Schulterdrücken stehend|lh|sv|ss tr|stange|2.5|6-10|150|Bauch und Gesäß fest, Stange nah am Gesicht vorbei.
lh-rudern|Rudern vorgebeugt|lh|or la|bi sh ur|stange|2.5|8-12|120|Rücken gerade, Stange zum Bauchnabel ziehen.
lh-kreuz|Kreuzheben|lh|ge bb ur|or qu|stange|2.5|5-8|180|Stange nah am Bein, Rücken gerade. Bei Rückenschmerzen abbrechen.
lh-rdl|Rumänisches Kreuzheben|lh|bb ge|ur|stange|2.5|8-10|150|Hüfte nach hinten schieben, bis es hinten im Bein zieht.
lh-knie|Kniebeuge|lh|qu ge|ad ur|stange|2.5|6-10|180|Tief einatmen, Bauch fest, Sicherungsstangen einstellen.
lh-front|Frontkniebeuge|lh|qu|ge ur|stange|2.5|6-10|180|Ellenbogen hoch, Oberkörper aufrecht.
lh-hip|Hip Thrust|lh|ge|bb|stange|5|8-12|120|Schulterblätter auf der Bank, Kinn zur Brust.
lh-curl|SZ-Curls|lh|bi|ua|sz|2.5|8-12|75|Ellenbogen bleiben am Körper, kein Schwung.
lh-scott|Scott-Curls mit SZ-Stange|lh|bi|ua|sz|2.5|8-12|75|Unten nicht ganz durchstrecken.
lh-french|French Press|lh|tr||sz|2.5|8-12|90|Zur Stirn oder knapp dahinter senken, Oberarme ruhig.
lh-eng|Enges Bankdrücken|lh|tr br|sv|stange|2.5|6-10|150|Hände schulterbreit, Ellenbogen nah am Körper.
lh-shrug|Shrugs|lh|or|ua|stange|5|10-15|90|Gerade hochziehen, nicht kreisen.

kh-bank|Bankdrücken|kh|br|tr sv|hantel|2|8-12|120|Hanteln seitlich der Brust senken, oben nicht zusammenschlagen.
kh-schraeg|Schrägbankdrücken|kh|br|sv tr|hantel|2|8-12|120|Bank auf etwa 30 Grad, Schulterblätter zusammen.
kh-flys|Fliegende|kh|br|sv|hantel|1|10-15|90|Arme leicht gebeugt, nur bis zur angenehmen Dehnung.
kh-schulter|Schulterdrücken|kh|sv|ss tr|hantel|2|8-12|120|Unterarme bleiben senkrecht.
kh-arnold|Arnold Press|kh|sv ss|tr|hantel|2|8-12|120|Unten Handflächen zum Gesicht, oben nach vorn gedreht.
kh-seit|Seitheben|kh|ss||hantel|1|12-15|60|Bis Schulterhöhe, leicht nach vorn gebeugt.
kh-hinten|Seitheben vorgebeugt|kh|sh|or|hantel|1|12-15|60|Oberkörper fast waagerecht, Arme nach außen.
kh-front|Frontheben|kh|sv||hantel|1|10-15|60|Bis Schulterhöhe, ohne Schwung.
kh-rudern1|Einarmiges Rudern|kh|la or|bi|hantel|2|8-12|90|Hand auf der Bank, Ellenbogen zur Hüfte ziehen.
kh-ruderbank|Rudern auf der Schrägbank|kh|or la|bi sh|hantel|2|8-12|90|Brust auf der Bank, Schulterblätter zusammen.
kh-curl|Bizepscurls|kh|bi|ua|hantel|1|8-12|75|Handfläche nach oben drehen, Ellenbogen fest.
kh-hammer|Hammercurls|kh|bi|ua|hantel|1|8-12|75|Daumen zeigen nach oben.
kh-konz|Konzentrationscurls|kh|bi||hantel|1|10-12|60|Ellenbogen innen am Oberschenkel.
kh-schraegcurl|Curls auf der Schrägbank|kh|bi|ua|hantel|1|8-12|75|Arme hängen hinter dem Körper, langsam ablassen.
kh-trizeps|Trizepsstrecken über Kopf|kh|tr||hantel|1|10-12|75|Ellenbogen zeigen nach oben.
kh-rdl|Rumänisches Kreuzheben|kh|bb ge|ur|hantel|2|8-12|120|Hanteln nah am Bein, Rücken gerade.
kh-goblet|Goblet Squat|kh|qu ge|ad|hantel|2|10-15|90|Eine Hantel vor der Brust, Ellenbogen zwischen die Knie.
kh-ausfall|Ausfallschritte|kh|qu ge|bb|hantel|2|8-12|90|Große Schritte, Oberkörper aufrecht.
kh-bulg|Bulgarian Split Squats|kh|qu ge|bb|hantel|2|8-12|120|Hinterer Fuß auf der Bank, Gewicht auf dem vorderen Bein.
kh-step|Step-ups|kh|qu ge|bb|hantel|2|8-12|90|Mit dem oberen Bein hochdrücken, nicht abspringen.
kh-shrug|Shrugs|kh|or|ua|hantel|2|10-15|75|Schultern hoch, oben kurz halten.

kg-klimm|Klimmzüge|kg|la|bi or|zusatz|2.5|5-10|150|Aus dem gestreckten Hang, Brust zur Stange.
kg-chin|Klimmzüge im Untergriff|kg|la bi|or|zusatz|2.5|5-10|150|Hände schulterbreit, ganz ablassen.
kg-dips|Dips am Barren|kg|br tr|sv|zusatz|2.5|6-12|120|Leicht nach vorn lehnen, Schultern nicht hochziehen.
kg-liege|Liegestütze|kg|br|tr sv|zusatz|2.5|10-20|90|Körper bleibt eine Linie.
kg-beinheben|Beinheben im Hang|kg|ba||zusatz|1|8-15|60|Becken einrollen, nicht schwingen.
kg-knieheben|Knieheben im Stütz|kg|ba||zusatz|1|10-15|60|Rücken ans Polster, Knie über Hüfthöhe.
kg-plank|Plank|kg|ba|ur|zeit|0|30-60|60|Ellenbogen unter den Schultern, Gesäß fest.
kg-seitplank|Seitstütz|kg|ba|ab|zeit|0|20-45|45|Hüfte hoch halten, beide Seiten gleich lang.
kg-crunch|Crunches|kg|ba||zusatz|1|15-20|45|Nur die Schulterblätter abheben.
kg-hyper|Rückenstrecker am Gestell|kg|ur ge|bb|zusatz|2.5|10-15|75|Polster unter der Hüfte, oben gerade bleiben.
kg-roller|Bauchroller|kg|ba|la|zusatz|0|6-12|75|Bauch fest, nur so weit, wie der Rücken gerade bleibt.
kg-trx|Rudern am TRX|kg|or|la bi|zusatz|0|10-15|75|Je flacher der Körper, desto schwerer.
kg-swing|Kettlebell Swings|kg|ge bb|ur|ges|4|12-20|75|Kraft kommt aus der Hüfte, Arme bleiben locker.
kg-liegeknie|Liegestütze auf den Knien|kg|br|tr sv|zusatz|2.5|8-20|90|Von den Knien bis zu den Schultern eine gerade Linie.
kg-liegefuss|Liegestütze, Füße erhöht|kg|br sv|tr|zusatz|2.5|8-20|120|Füße auf einen Stuhl oder das Sofa, Bauch fest.
kg-liegeeng|Enge Liegestütze|kg|tr br|sv|zusatz|2.5|8-20|90|Hände unter der Brust, Ellenbogen nah am Körper.
kg-pike|Pike-Liegestütze|kg|sv|ss tr|zusatz|2.5|6-15|120|Po hoch wie ein Dach, dann den Kopf zwischen die Hände senken.
kg-dipstuhl|Dips an der Stuhlkante|kg|tr|br sv|zusatz|2.5|8-20|90|Stuhl an die Wand. Nur so tief, bis die Oberarme waagerecht sind.
kg-knie|Kniebeugen|kg|qu ge|ad|zusatz|2.5|15-30|90|Fersen bleiben unten, Knie zeigen in Richtung der Zehen.
kg-ausfall|Ausfallschritte|kg|qu ge|bb|zusatz|2.5|10-20|90|Zähl die Wiederholungen je Bein. Oberkörper aufrecht.
kg-bulg|Bulgarische Kniebeugen|kg|qu ge|bb|zusatz|2.5|8-20|120|Zähl je Bein. Der hintere Fuß liegt auf einem Stuhl.
kg-bruecke|Beckenheben|kg|ge|bb|zusatz|5|15-30|90|Oben den Po fest anspannen und kurz halten.
kg-bruecke1|Beckenheben einbeinig|kg|ge bb||zusatz|5|10-20|90|Zähl je Bein. Das Becken bleibt gerade.
kg-beuger|Beinbeuger mit Handtuch|kg|bb|ge|zusatz|0|8-15|90|Fersen auf ein Handtuch, der Boden muss glatt sein. Der Po bleibt oben.
kg-wade|Wadenheben auf der Stufe|kg|wa||zusatz|5|15-30|75|Fußballen auf eine Stufe, festhalten, unten voll dehnen.
kg-superman|Rückenstrecker am Boden|kg|ur|ge or|zusatz|0|12-20|60|Arme und Beine nur wenig anheben, oben kurz halten.
kg-tuer|Rudern im Türrahmen|kg|or la|bi sh|zusatz|0|12-25|75|Halt dich am Rahmen fest, nie an der Tür. Mehr Schräglage ist schwerer.
kg-tisch|Rudern unter dem Tisch|kg|or la|bi sh|zusatz|0|8-15|120|Nur mit einem schweren Tisch, der nicht kippt. Kein Glas, kein Klapptisch.
kg-curl|Bizepscurls mit Handtuch|kg|bi|ua|zusatz|0|10-20|60|Der Fuß steht in der Schlaufe und drückt gegen die Arme.
kg-beinheblieg|Beinheben im Liegen|kg|ba||zusatz|0|10-20|60|Der untere Rücken bleibt am Boden, sonst die Knie beugen.
kg-bergsteiger|Bergsteiger|kg|ba|sv qu|zeit|0|20-45|45|Hände unter den Schultern, die Knie abwechselnd zur Brust.

ca-lauf|Laufband|ca|||cardio|0|10-30|0|Tempo so, dass du noch in ganzen Sätzen reden kannst.
ca-stair|Stairmaster|ca|||cardio|0|10-20|0|Aufrecht stehen, nicht auf die Griffe stützen.
ca-cross|Crosstrainer|ca|||cardio|0|10-30|0|Gleichmäßig treten, Fersen bleiben unten.
ca-rad|Fahrrad-Ergometer|ca|||cardio|0|10-30|0|Sattel so hoch, dass das Knie unten leicht gebeugt bleibt.
ca-ruder|Rudergerät Concept2|ca|||cardio|0|5-20|0|Erst Beine, dann Rücken, dann Arme. Zurück umgekehrt.
ca-air|Air Bike|ca|||cardio|0|5-15|0|Arme und Beine arbeiten zusammen.
`;

// Diese Übungen gehen ohne Geräte, höchstens mit Stuhl, Tisch, Türrahmen oder Handtuch. Steht als u.ohne an der Übung.
// hoch und tief: die nächste schwerere und leichtere Übung. mehr und weniger: womit dieselbe schwerer oder leichter wird.
// acht: worauf man jedes Mal achten muss, damit nichts kippt oder rutscht. teil: Anteil vom Körpergewicht, den man drückt (Ebben und andere 2011). Zählt nur, wenn Gewicht dazukommt.
const OHNE = {
  'kg-liegeknie': { hoch: 'kg-liege', weniger: 'Leg die Hände auf eine Tischkante oder an die Wand.', teil: 0.49 }, 'kg-liege': { hoch: 'kg-liegefuss', tief: 'kg-liegeknie', teil: 0.64 }, 'kg-liegefuss': { acht: 'Stell den Stuhl an die Wand, damit er nicht wegrutscht.', tief: 'kg-liege', mehr: 'Lass jetzt drei Sekunden lang ab.', teil: 0.74 },
  'kg-dipstuhl': { acht: 'Stell den Stuhl an die Wand, damit er nicht wegrutscht.', hoch: 'kg-liegeeng', weniger: 'Stell die Füße näher an den Stuhl.' }, 'kg-liegeeng': { tief: 'kg-dipstuhl', mehr: 'Lass jetzt drei Sekunden lang ab oder stell die Füße auf einen Stuhl.', teil: 0.64 }, 'kg-pike': { mehr: 'Stell jetzt die Füße auf einen Stuhl.', weniger: 'Stell die Füße weiter weg von den Händen.' },
  'kg-knie': { hoch: 'kg-ausfall', weniger: 'Setz dich auf einen Stuhl ab und steh wieder auf.' }, 'kg-ausfall': { hoch: 'kg-bulg', tief: 'kg-knie' }, 'kg-bulg': { acht: 'Stell den Stuhl an die Wand, damit er nicht wegrutscht.', tief: 'kg-ausfall', mehr: 'Lass jetzt drei Sekunden lang ab oder setz einen vollen Rucksack auf.' },
  'kg-bruecke': { hoch: 'kg-bruecke1', weniger: 'Stell die Füße näher an den Po.' }, 'kg-bruecke1': { tief: 'kg-bruecke', mehr: 'Stell jetzt den Fuß auf einen Stuhl.' }, 'kg-beuger': { tief: 'kg-bruecke1', mehr: 'Mach es jetzt mit einem Bein.' }, 'kg-wade': { mehr: 'Mach es jetzt mit einem Bein.', weniger: 'Mach es auf dem Boden.' },
  'kg-superman': { mehr: 'Halte jetzt oben drei Sekunden.', weniger: 'Heb nur die Arme und lass die Beine liegen.' }, 'kg-tuer': { acht: 'Halt dich am Rahmen fest, nie an der Tür.', hoch: 'kg-tisch', weniger: 'Stell dich aufrechter hin.' }, 'kg-tisch': { acht: 'Prüf jedes Mal, ob der Tisch fest steht und nicht kippt.', tief: 'kg-tuer', mehr: 'Stell jetzt die Füße auf einen Stuhl.' }, 'kg-curl': { mehr: 'Drück mit dem Bein stärker dagegen.', weniger: 'Drück mit dem Bein weniger dagegen.' },
  'kg-crunch': { hoch: 'kg-beinheblieg', weniger: 'Leg die Arme auf die Brust statt an den Kopf.' }, 'kg-beinheblieg': { tief: 'kg-crunch', mehr: 'Lass jetzt drei Sekunden lang ab.' }, 'kg-plank': { mehr: 'Heb jetzt abwechselnd ein Bein an.', weniger: 'Stütz dich auf die Knie.' }, 'kg-seitplank': { mehr: 'Heb jetzt das obere Bein an.', weniger: 'Leg das untere Knie ab.' }, 'kg-bergsteiger': { mehr: 'Zieh die Knie jetzt schneller an.', weniger: 'Geh langsamer, Schritt für Schritt.' },
};

// Satzpausen: 2 Minuten bei kleinen Übungen, 2,5 bis 3 bei den schweren. In der Tabelle steht noch der frühere, kürzere Wert.
export const satzpause = p => !p ? 0 : p < 120 ? 120 : p < 150 ? 150 : 180;
export const UEBUNGEN = T.trim().split('\n').filter(Boolean).map(z => {
  const [id, name, gruppe, prim, sek, art, schritt, bereich, pause, hinweis] = z.split('|');
  const [von, bis] = bereich.split('-').map(Number);
  return {
    id, name, gruppe, art, hinweis,
    prim: prim ? prim.split(' ') : [], sek: sek ? sek.split(' ') : [],
    schritt: Number(schritt), von, bis, pause: satzpause(Number(pause)), pauseAlt: Number(pause), ...(OHNE[id] ? { ohne: OHNE[id] } : {}),
  };
});

// Andere Schreibweisen für den Import alter Daten
export const NAMENSHILFE = {
  'bench press': 'lh-bank', 'flachbankdrucken': 'lh-bank', 'bankdrucken langhantel': 'lh-bank',
  'incline bench press': 'lh-schraeg', 'incline dumbbell press': 'kh-schraeg', 'schragbankdrucken kurzhantel': 'kh-schraeg',
  'dumbbell press': 'kh-bank', 'bankdrucken kurzhantel': 'kh-bank', 'chest press': 'ma-brust',
  'lat pulldown': 'ma-lat', 'latziehen': 'ma-lat', 'latzug': 'ma-lat', 'latzug zur brust': 'ma-lat',
  'pull ups': 'kg-klimm', 'pull up': 'kg-klimm', 'klimmzug': 'kg-klimm', 'chin ups': 'kg-chin',
  'seated row': 'ka-rudern', 'cable row': 'ka-rudern', 'kabelrudern': 'ka-rudern', 'rudern am kabel': 'ka-rudern',
  'rudern maschine': 'ma-rudern', 'machine row': 'ma-rudern', 'barbell row': 'lh-rudern', 'langhantelrudern': 'lh-rudern',
  'shoulder press': 'ma-schulter', 'schulterdrucken maschine': 'ma-schulter', 'schulterdrucken kurzhantel': 'kh-schulter',
  'overhead press': 'lh-schulter', 'military press': 'lh-schulter', 'lateral raise': 'kh-seit', 'lateral raises': 'kh-seit',
  'seitheben kurzhantel': 'kh-seit', 'seitheben maschine': 'ma-seit', 'butterfly maschine': 'ma-butterfly', 'pec deck': 'ma-butterfly',
  'reverse butterfly': 'ma-reverse', 'reverse fly': 'ma-reverse', 'leg press': 'hs-presse', 'beinpresse': 'hs-presse',
  'leg extension': 'ma-beinstrecker', 'leg extensions': 'ma-beinstrecker', 'leg curl': 'ma-beugersitz',
  'seated leg curl': 'ma-beugersitz', 'lying leg curl': 'ma-beugerliegend', 'beinbeuger': 'ma-beugersitz', 'beincurls': 'ma-beugersitz',
  'squat': 'lh-knie', 'squats': 'lh-knie', 'kniebeugen': 'lh-knie', 'hack squat': 'hs-hack', 'hackenschmidt': 'hs-hack',
  'deadlift': 'lh-kreuz', 'romanian deadlift': 'lh-rdl', 'rdl': 'lh-rdl', 'hip thrusts': 'lh-hip', 'hip thrust': 'lh-hip',
  'bulgarian split squat': 'kh-bulg', 'lunges': 'kh-ausfall', 'calf raise': 'ma-wadesteh', 'wadenheben': 'ma-wadesteh',
  'seated calf raise': 'ma-wadesitz', 'biceps curl': 'kh-curl', 'bizepscurls kurzhantel': 'kh-curl', 'kurzhantelcurls': 'kh-curl',
  'preacher curls': 'ma-scott', 'preacher curl': 'ma-scott', 'preacher curls maschine': 'ma-scott', 'preacher curls sz stange': 'lh-scott',
  'hammer curls': 'kh-hammer', 'hammer curl': 'kh-hammer', 'triceps pushdown': 'ka-trizeps', 'trizepsdrucken': 'ka-trizeps',
  'trizepsdrucken kabel': 'ka-trizeps', 'overhead triceps extension': 'ka-ueberkopf', 'face pull': 'ka-face',
  'abduktoren': 'ma-abd', 'adduktoren': 'ma-add', 'abductor': 'ma-abd', 'adductor': 'ma-add',
  'leg raises': 'kg-beinheben', 'hanging leg raise': 'kg-beinheben', 'cable crunch': 'ka-crunch', 'crunch maschine': 'ma-bauch',
  'knee push ups': 'kg-liegeknie', 'decline push ups': 'kg-liegefuss', 'diamond push ups': 'kg-liegeeng', 'close grip push ups': 'kg-liegeeng', 'pike push ups': 'kg-pike', 'bench dips': 'kg-dipstuhl', 'bodyweight squat': 'kg-knie', 'air squat': 'kg-knie', 'kniebeugen ohne gewicht': 'kg-knie',
  'glute bridge': 'kg-bruecke', 'single leg glute bridge': 'kg-bruecke1', 'inverted row': 'kg-tisch', 'superman': 'kg-superman', 'lying leg raise': 'kg-beinheblieg', 'mountain climbers': 'kg-bergsteiger',
  'push ups': 'kg-liege', 'liegestutz': 'kg-liege', 'dip': 'kg-dips', 'dips': 'kg-dips', 'hyperextensions': 'kg-hyper',
};
