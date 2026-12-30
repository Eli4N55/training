// Startplan, häufige Lebensmittel mit Portionen und Vorlagen für den Essensplan.
// Alle Codes gehören zum Bundeslebensmittelschlüssel (BLS 4.0).

// Den Startplan sehen alle, die noch keinen eigenen haben, auch Neulinge. Darum keine freie Langhantel.
// wtag: 0 = Montag ... 6 = Sonntag, alt = zweiter möglicher Tag
export const START_PLAN = {
  tage: [
    { id: 'oa', name: 'Oberkörper A', region: 'o', wtag: 0, ueb: [
      ['ma-brust', 3], ['ma-lat', 3], ['ma-schulter', 3], ['ka-rudern', 3], ['kh-seit', 3], ['ka-curl', 3], ['ka-seil', 3]] },
    { id: 'ob', name: 'Oberkörper B', region: 'o', wtag: 2, ueb: [
      ['kh-schraeg', 3], ['ma-rudern', 3], ['ma-butterfly', 3], ['ma-lateng', 3], ['ma-reverse', 3], ['kh-hammer', 3], ['ka-ueberkopf', 3]] },
    { id: 'ua', name: 'Unterkörper A', region: 'u', wtag: 3, ueb: [
      ['ma-presse', 3], ['kh-rdl', 3], ['ma-beinstrecker', 3], ['ma-beugersitz', 3], ['ma-wadesteh', 4], ['ma-bauch', 3]] },
    { id: 'ub', name: 'Unterkörper B', region: 'u', wtag: 5, alt: 6, ueb: [
      ['kh-goblet', 3], ['ma-glute', 3], ['kh-bulg', 3], ['ma-beugerliegend', 3], ['ma-add', 2], ['ma-wadesitz', 4], ['kg-beinheben', 3]] },
  ],
};

// Code | kurzer Name | Portion | Gramm (ca.)
export const HAEUFIG = `
C133000|Haferflocken|1 Portion|60
M713100|Magerquark|halber Becher|250
M710100|Skyr|1 Portion|200
M711100|Körniger Frischkäse|1 Becher|200
M141300|Naturjoghurt 3,5 %|1 Portion|150
M141200|Naturjoghurt 1,5 %|1 Portion|150
V416100|Hähnchenbrust, roh|1 Filet|180
V416182|Hähnchenbrust, gebraten ohne Fett|1 Filet|130
V486100|Putenbrust, roh|1 Portion|180
V486182|Putenbrust, gebraten ohne Fett|1 Portion|130
C352000|Reis, roh|1 Portion|80
C352032|Reis, gekocht|1 Portion|200
E401000|Nudeln, roh|1 Portion|100
E401032|Nudeln, gekocht|1 Portion|220
E510000|Vollkornnudeln, roh|1 Portion|100
E500032|Vollkornnudeln, gekocht|1 Portion|220
K110100|Kartoffeln geschält, roh|1 mittlere|90
K110132|Kartoffeln geschält, gekocht|1 mittlere|85
K420100|Süßkartoffel, roh|1 mittlere|250
E111100|Ei, roh|1 Ei (M)|55
E111132|Ei, gekocht|1 Ei (M)|55
E113100|Eiklar, roh|1 Eiklar|35
M113200|Milch 1,5 %|1 Glas|200
M111300|Milch 3,5 %|1 Glas|200
F503100|Banane|1 mittlere|120
F110100|Apfel|1 mittlerer|180
F304100|Heidelbeeren|1 Handvoll|80
F301100|Erdbeeren|1 Schale|150
F302100|Himbeeren|1 Handvoll|80
F603100|Orange|1 mittlere|150
F310100|Weintrauben|1 Handvoll|100
F502100|Avocado|halbe|80
B101000|Vollkornbrot|1 Scheibe|50
B271000|Roggenmischbrot|1 Scheibe|45
B254000|Toastbrot|1 Scheibe|25
B511000|Brötchen|1 Stück|60
B401000|Vollkornbrötchen|1 Stück|65
B881100|Eiweißbrot|1 Scheibe|50
B783012|Wrap (Weizentortilla)|1 Stück|60
C532700|Reiswaffeln|1 Stück|8
C514200|Knuspermüsli|1 Portion|50
C515400|Cornflakes|1 Portion|40
Q120000|Olivenöl|1 Esslöffel|10
Q180000|Rapsöl|1 Esslöffel|10
Q630000|Butter|1 Teelöffel|5
H880200|Erdnussbutter|1 Esslöffel|20
H210100|Mandeln|1 Handvoll|25
H120100|Walnüsse|1 Handvoll|25
H170100|Cashewkerne|1 Handvoll|25
G312100|Brokkoli, roh|1 Portion|200
G312132|Brokkoli, gekocht|1 Portion|200
G543100|Paprika rot, roh|1 Stück|150
G520100|Gurke|halbe|200
G561100|Tomate|1 mittlere|80
G620100|Karotte, roh|1 mittlere|80
G211100|Spinat, roh|1 Portion|100
G103100|Eisbergsalat|1 Portion|80
G480100|Zwiebel|1 mittlere|80
K701100|Champignons, roh|1 Portion|150
G582100|Zucchini, roh|1 mittlere|200
G760232|Erbsen, tiefgekühlt, gekocht|1 Portion|150
G570902|Mais aus der Dose|1 kleine Dose|140
H742902|Kidneybohnen aus der Dose|halbe Dose|125
H730132|Linsen, gekocht|1 Portion|200
H730000|Rote Linsen, roh|1 Portion|80
G770432|Kichererbsen, gekocht|1 Portion|150
R161200|Passierte Tomaten|halbe Packung|250
U070100|Rinderhack mager (Tatar), roh|1 Portion|150
U010100|Rinderhack, roh|1 Portion|150
U050100|Hackfleisch gemischt, roh|1 Portion|150
U131100|Rindersteak, roh|1 Stück|200
U611100|Schweinefilet, roh|1 Portion|180
T410100|Lachs, roh|1 Filet|125
T121902|Thunfisch im eigenen Saft|1 Dose|130
T207100|Seelachs, roh|1 Filet|150
T753100|Garnelen, roh|1 Portion|150
M402600|Gouda 48 %|1 Scheibe|25
M402400|Gouda 30 %|1 Scheibe|25
M032100|Mozzarella|1 Kugel|125
M0A1000|Mozzarella leicht|1 Kugel|125
M012200|Feta|1 Portion|50
M306400|Parmesan|1 Esslöffel|10
M730100|Harzer (Sauermilchkäse)|1 Portion|100
W424000|Kochschinken|1 Scheibe|20
W561000|Putenbrust, Aufschnitt|1 Scheibe|15
W140000|Salami|1 Scheibe|10
H861000|Tofu|1 Portion|150
C119200|Couscous, roh|1 Portion|70
C119100|Bulgur, roh|1 Portion|70
C118000|Quinoa, roh|1 Portion|70
S120000|Honig|1 Teelöffel|10
S132000|Konfitüre|1 Esslöffel|20
S145000|Nuss-Nougat-Creme|1 Esslöffel|20
R141100|Ketchup|1 Esslöffel|17
Q991000|Mayonnaise|1 Esslöffel|15
H410100|Leinsamen|1 Esslöffel|10
H480100|Chiasamen|1 Esslöffel|10
C660000|Haferdrink|1 Glas|200
H841100|Sojadrink|1 Glas|200
S570000|Bitterschokolade|1 Rippe|17
S539900|Vollmilchschokolade|1 Rippe|17
S830000|Müsliriegel|1 Riegel|25
X654042|Pommes frites|1 Portion|150
X912033|Pizza Margherita|1 Pizza|350
X914133|Pizza Salami|1 Pizza|350
Y921162|Döner mit Geflügel|1 Döner|350
Y921062|Döner mit Kalb/Rind|1 Döner|350
Y911060|Hamburger|1 Stück|110
N330000|Cola|1 Glas|200
N256000|Apfelschorle|1 Glas|200
F603600|Orangensaft|1 Glas|200
`.trim().split('\n').map(z => { const [c, n, pn, pg] = z.split('|'); return { c, n, pn, pg: Number(pg) }; });

// Vorlagen für den Essensplan. rolle: e = Eiweißquelle, k = Sättigung, '' = bleibt gleich
export const MAHLZEITEN = {
  frueh: [
    { n: 'Haferflocken mit Quark und Heidelbeeren', t: [['C133000', 70, 'k'], ['M713100', 200, 'e'], ['M113200', 150, ''], ['F304100', 100, '']] },
    { n: 'Rührei mit Vollkornbrot und Tomate', t: [['E111100', 165, 'e'], ['B101000', 100, 'k'], ['Q180000', 5, ''], ['G561100', 160, '']] },
    { n: 'Skyr mit Banane, Hafer und Walnüssen', t: [['M710100', 250, 'e'], ['C133000', 60, 'k'], ['F503100', 120, ''], ['H120100', 15, '']] },
    { n: 'Vollkornbrötchen mit Putenbrust und Käse', t: [['B401000', 130, 'k'], ['W561000', 75, 'e'], ['M402400', 50, 'e'], ['G520100', 100, '']] },
  ],
  mittag: [
    { n: 'Hähnchen mit Reis und Brokkoli', t: [['V416100', 180, 'e'], ['C352000', 90, 'k'], ['G312100', 250, ''], ['Q120000', 10, '']] },
    { n: 'Vollkornnudeln mit magerer Hacksauce', t: [['E510000', 100, 'k'], ['U070100', 150, 'e'], ['R161200', 250, ''], ['Q120000', 8, ''], ['M306400', 10, '']] },
    { n: 'Lachs mit Süßkartoffel und Spinat', t: [['T410100', 150, 'e'], ['K420100', 300, 'k'], ['G211100', 200, ''], ['Q120000', 5, '']] },
    { n: 'Chili con Carne mit Reis', t: [['U070100', 140, 'e'], ['C352000', 60, 'k'], ['H742902', 125, ''], ['G570902', 70, ''], ['R161200', 200, ''], ['Q180000', 5, '']] },
    { n: 'Linsencurry mit Tofu und Reis', t: [['H861000', 150, 'e'], ['H730000', 60, ''], ['C352000', 60, 'k'], ['H154000', 60, ''], ['G620100', 100, '']] },
    { n: 'Putenpfanne mit Couscous und Zucchini', t: [['V486100', 180, 'e'], ['C119200', 85, 'k'], ['G582100', 200, ''], ['G543100', 100, ''], ['Q120000', 10, '']] },
  ],
  abend: [
    { n: 'Brot mit körnigem Frischkäse und Ei', t: [['B101000', 150, 'k'], ['M711100', 200, 'e'], ['E111132', 55, ''], ['G543100', 150, '']] },
    { n: 'Thunfisch-Bohnen-Salat mit Brot', t: [['T121902', 130, 'e'], ['H742902', 125, ''], ['G570902', 70, ''], ['G543100', 100, ''], ['Q120000', 10, ''], ['B101000', 100, 'k']] },
    { n: 'Wraps mit Hähnchen und Salat', t: [['B783012', 120, 'k'], ['V416100', 150, 'e'], ['G103100', 80, ''], ['G561100', 100, ''], ['M141200', 60, '']] },
    { n: 'Kartoffeln mit Quark und Leinöl', t: [['K110100', 450, 'k'], ['M713100', 300, 'e'], ['Q160000', 10, ''], ['G520100', 150, '']] },
    { n: 'Omelett mit Feta, Spinat und Kartoffeln', t: [['E111100', 165, 'e'], ['M012200', 40, ''], ['G211100', 100, ''], ['K110100', 300, 'k'], ['Q180000', 5, '']] },
  ],
  snack: [
    { n: 'Magerquark mit Banane und Honig', t: [['M713100', 250, 'e'], ['F503100', 120, 'k'], ['S120000', 10, '']] },
    { n: 'Skyr mit Himbeeren und Mandeln', t: [['M710100', 250, 'e'], ['F302100', 125, ''], ['H210100', 20, '']] },
    { n: 'Reiswaffeln mit Erdnussbutter und Skyr', t: [['C532700', 32, 'k'], ['H880200', 20, ''], ['M710100', 150, 'e']] },
    { n: 'Apfel, Mandeln und körniger Frischkäse', t: [['F110100', 180, ''], ['H210100', 25, ''], ['M711100', 200, 'e']] },
    { n: 'Joghurt mit Knuspermüsli', t: [['M141200', 250, 'e'], ['C514200', 50, 'k']] },
  ],
  // Zusätzliche Zwischenmahlzeit ab 2500 kcal, vor allem Kohlenhydrate
  extra: [
    { n: 'Brot mit Erdnussbutter und Banane', t: [['B101000', 60, 'k'], ['H880200', 25, ''], ['F503100', 120, '']] },
    { n: 'Knuspermüsli mit Milch', t: [['C514200', 60, 'k'], ['M113200', 200, '']] },
    { n: 'Reiswaffeln mit Honig, dazu Nüsse', t: [['C532700', 40, 'k'], ['S120000', 20, ''], ['H170100', 25, '']] },
    { n: 'Haferflocken mit Apfel und Honig', t: [['C133000', 60, 'k'], ['F110100', 150, ''], ['S120000', 10, ''], ['M113200', 100, '']] },
  ],
};
export const STUECK = { E111100: 55, E111132: 55 };
