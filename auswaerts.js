// Auswärts essen: häufige Gerichte mit üblichen Portionen, der Text für die KI und die ehrliche Spanne beim Schätzen.
import { norm, naehr, addiere, MEHR } from './logik.js';
import { EIN_BLOCK, block } from './coach.js';
import { inEinheit } from './naehrwerte.js';

// VORGABE: So viel Prozent kann eine Schätzung danebenliegen, wenn nichts anderes bekannt ist. OFFIZIELL: Werte einer Kette, die eine KI auswendig kennt.
// NAH: Weicht die Tabelle weiter ab, gilt erst mal der Wert der KI, denn im Restaurant kann die Soße fetter sein als in der Tabelle.
export const VORGABE = 30, OFFIZIELL = 10, NAH = 0.15;

/* ---------- Gerichte zum Antippen ---------- */
// Alle Nährwerte kommen aus der Lebensmittelliste (Bundeslebensmittelschlüssel). Hier stehen nur Codes und übliche Gramm für eine normale Portion.
// Name | Code Gramm, bei mehreren Teilen mit kurzem Namen | Stichwörter | eigene Größen, die übliche mit *
export const GRUPPEN = ['Imbiss', 'Pizza, Nudeln, Salat', 'Asiatisch', 'Gasthaus', 'Süßes', 'Getränke'], TRINKEN = 5;
const GROESSEN = 'halb 0.5, klein 0.75, *normal 1, groß 1.3', GLAS = '0,2 l 200, *0,33 l 330, 0,5 l 500, 1 l 1000';
export const GERICHTE = `
Döner mit Hähnchen|Y921162 350|döner,döner hähnchen,döner mit hähnchen,döner mit huhn,döner mit pute,döner mit geflügel,döner kebab,hähnchendöner,kebab,kebap
Döner mit Kalb oder Rind|Y921062 350|döner kalb,döner rind,döner mit kalb,döner mit rind,kalbsdöner
Dürüm mit Hähnchen|B783012 110 Fladen + V422072 110 Fleisch + X201160 90 Salat + X358140 50 Soße|dürüm,yufka,dürüm döner,döner dürüm,dürüm mit hähnchen
Lahmacun mit Salat|Y9A1090 250|lahmacun,türkische pizza,lahmacun mit salat
Falafel im Brot|Y9A1060 350|falafel,falafel im brot,falafel döner
Currywurst|Y943032 200|currywurst
Bratwurst im Brötchen|Y942062 180|bratwurst,bratwurst im brötchen,bratwurst mit brötchen
Pommes|X654042 150|pommes,pommes frites,fritten
Pommes mit Mayo|Y910060 180|pommes mayo,pommes mit mayo,pommes mit mayonnaise,pommes mit majo
Cheeseburger, klein|Y911160 120|cheeseburger,hamburger|*1 Stück 120, 2 Stück 240, 3 Stück 360
Großer Burger|Y911360 300|burger
Halbes Hähnchen|Y560322 280|halbes hähnchen,halber hahn,brathähnchen,broiler,hendl
~
Pizza Margherita|X912033 400|pizza,pizza margherita,margherita
Pizza Salami|X914133 400|pizza salami,salamipizza,pizza mit salami
Pizza Schinken|X912412 400|pizza schinken,pizza mit schinken,pizza prosciutto,schinkenpizza
Spaghetti Bolognese|X740433 400|bolognese,spaghetti bolognese,nudeln bolognese,nudeln mit hackfleischsoße
Spaghetti Carbonara|X740733 400|carbonara,spaghetti carbonara,nudeln carbonara
Lasagne|X730033 400|lasagne
Salat mit Essig und Öl|X201400 250|salat,gemischter salat,salat mit essig und öl
Salat mit Joghurtsoße|X201600 250|salat mit joghurt,salat mit joghurtsoße,salat mit joghurtdressing,salat mit joghurt dressing
Salat mit Hähnchen|X201400 300 Salat + Y562032 130 Hähnchen + B781200 60 Baguette|salat mit hähnchen,salat mit hähnchenbrust,salat mit pute,salat mit putenstreifen,salat mit hähnchenstreifen
~
Gebratene Nudeln mit Hähnchen|X891212 450 Nudeln + Q180000 15 Öl|gebratene nudeln,asia nudeln,asianudeln,chinanudeln,chinesische nudeln,bami goreng,gebratene nudeln mit hähnchen
Gebratener Reis|X891133 450 Reis + Q180000 15 Öl|gebratener reis,nasi goreng,eierreis
Curry mit Hähnchen und Reis|C352032 250 Reis + X3A6010 150 Currysoße + Y562032 110 Hähnchen + G994182 100 Gemüse|curry,curry mit reis,curry mit hähnchen,rotes curry,gelbes curry,grünes curry
Sushi mit Lachs|Y627112 300|sushi,maki,nigiri|6 Stück 150, *12 Stück 300, 18 Stück 450
~
Schnitzel mit Pommes|Y332132 180 Schnitzel + X654042 200 Pommes|schnitzel,schnitzel mit pommes,schnitzel pommes
Steak mit Kräuterbutter|Y135132 220|steak,rumpsteak,rindersteak,steak mit kräuterbutter
Käsespätzle|X711412 400 Käsespätzle + G860192 15 Röstzwiebeln + Q630000 10 Butter|käsespätzle,kässpätzle,spätzle mit käse
Schweinebraten mit Klößen|Y352212 150 Braten + X677042 200 Klöße + X330043 120 Soße + X537063 120 Rotkohl|schweinebraten,braten mit klößen,schweinebraten mit klößen,schweinebraten mit knödeln,braten mit knödeln
Flammkuchen|X934412 300|flammkuchen
~
Eis|S243000 120|eis,eis in der waffel,kugeln eis,kugel eis|1 Kugel 60, *2 Kugeln 120, 3 Kugeln 180, 4 Kugeln 240
Eisbecher mit Sahne|Y992060 300|eisbecher,eisbecher mit sahne
Crêpe mit Nuss-Nougat-Creme|X929212 110 Crêpe + S145000 35 Creme|crêpe,crepe,crêpe mit nutella,crepes
Stück Käsekuchen|D480200 150|käsekuchen,stück käsekuchen
~
Cola oder Limo|N330000 330|cola,fanta,sprite,limo,limonade,spezi|${GLAS}
Apfelschorle|N256000 330|apfelschorle,schorle|${GLAS}
Latte macchiato|N418000 300|latte macchiato,latte,milchkaffee|klein 200, *normal 300, groß 400
Bier !|P163000 500|bier,pils,helles|0,3 l 300, *0,5 l 500, 1 l 1000
Radler !|P192000 500|radler,alster|0,3 l 300, *0,5 l 500, 1 l 1000
Wein !|P2A3000 200|wein,rotwein,weißwein|0,1 l 100, *0,2 l 200, 0,4 l 400
`.trim().split('\n').reduce(([l, g], z) => {
  if (z === '~') return [l, g + 1];
  const [n, t, w, gr] = z.split('|'), teile = t.split(' + ').map(x => { const [c, m, ...r] = x.split(' '); return { c, g: +m, n: r.join(' ') }; }), normal = teile.reduce((a, x) => a + x.g, 0);
  const st = (gr || GROESSEN).split(', ').map(x => { const [, da, name, v] = /^(\*?)(.+) ([\d.]+)$/.exec(x); return { n: name, f: gr ? v / normal : +v, da: !!da }; });
  l.push({ n: n.replace(' !', ''), gruppe: g, teile, w: w.split(',').map(norm), st, std: st.findIndex(x => x.da), eigene: !!gr, eh: g === TRINKEN ? 'ml' : 'g', ca: g === TRINKEN ? 0 : VORGABE, alk: n.endsWith(' !') }); return [l, g];
}, [[], 0])[0];
export const DAZU = ['Pommes', 'Cola oder Limo', 'Apfelschorle', 'Bier'].map(n => GERICHTE.findIndex(g => g.n === n));

// Mehrere Zutaten zu einem Eintrag, damit das Tagebuch kurz bleibt. Fehlt eine Angabe bei mehr als einem Zehntel der Kalorien, bleibt sie unbekannt.
export function alsEins(n, l, ca, q = l.every(x => x.q === 'bls') ? 'bls' : 'claude') {
  const g = Math.max(1, Math.round(l.reduce((a, x) => a + x.g, 0))), s = addiere(l.map(x => naehr(x.p, x.g))), je = v => Math.round(v / g * 1e4) / 100, p = { kcal: je(s.kcal), e: je(s.e), k: je(s.k), f: je(s.f) };
  for (const k of MEHR) if (s.ohne[k] <= s.kcal * 0.1) p[k] = je(s[k]);
  return { n, marke: '', q, ref: '', eh: 'g', g, p, ...(ca ? { ca } : {}) };
}
// Ein Gericht in der gewählten Größe als Eintrag fürs Tagebuch. map: Code zu Lebensmittel
export function alsEintrag(g, stufe, map) {
  const f = (g.st[stufe] || g.st[g.std]).f, l = g.teile.map(x => ({ c: x.c, g: x.g * f, p: map.get(x.c).p, q: 'bls' }));
  if (l.length > 1) return alsEins(g.n, l, g.ca);
  const { kcal, e, k, f: fett, ...mehr } = g.eh === 'ml' ? inEinheit({ ...map.get(l[0].c), einheit: 'g' }, 'ml').p : l[0].p; return { n: g.n, marke: '', q: 'bls', ref: l[0].c, eh: g.eh, g: Math.round(l[0].g), p: { kcal: kcal || 0, e: e || 0, k: k || 0, f: fett || 0, ...Object.fromEntries(Object.entries(mehr).filter(([, v]) => v != null)) }, ...(g.ca ? { ca: g.ca } : {}) };
}
export const woraus = (g, stufe) => g.teile.length > 1 ? g.teile.map(x => `${x.n} ${Math.round(x.g * g.st[stufe].f / 5) * 5} g`).join(', ') : '';

/* ---------- Spanne ---------- */
// Glatte Zahlen, damit es nicht genauer aussieht, als es ist
const glatt = k => { const s = k >= 300 ? 50 : 10; return Math.max(0, Math.round(k / s) * s); };
// l: [{ kcal, ca }]. Gleich große Fehler gehen oft in dieselbe Richtung, darum zählen sie voll zusammen.
export function spanne(l) {
  const kcal = l.reduce((a, x) => a + x.kcal, 0), u = l.reduce((a, x) => a + x.kcal * (x.ca || 0) / 100, 0);
  const von = glatt(kcal - u), bis = glatt(kcal + u); return u < Math.max(10, kcal * 0.03) || von === bis ? null : { kcal, von, bis }; // „zwischen 600 und 600“ sagt nichts
}

/* ---------- Beschreibung: Was davon kennt die App schon? ---------- */
const DAVOR = /(?:^| )(halbe[rs]?|kleine[rsn]?|grosse[rsn]?|ohne|kein|keine[rn]?)(?: (?:portion|teller|schale|schussel|stuck|becher|glas|viel))? $/, DANACH = /^ (gross|klein|light|zero|ohne zucker)(?= |$)/;
export function erkannt(text, alk = true) {
  const s = ` ${norm(text).replace(/[.%]/g, ' ').replace(/\s+/g, ' ')} `, funde = [];
  GERICHTE.forEach((g, i) => { if (!g.alk || alk) for (const w of g.w) for (let p = s.indexOf(` ${w}`); p >= 0; p = s.indexOf(` ${w}`, p + 1)) if (/^(s|n|en)? /.test(s.slice(p + 1 + w.length))) funde.push({ i, w, a: p + 1, b: p + 1 + w.length }); });
  const l = []; for (const f of funde.sort((x, y) => y.w.length - x.w.length)) if (!l.some(x => f.a < x.b && x.a < f.b)) l.push(f);
  return l.sort((x, y) => x.a - y.a).flatMap(({ i, a, b }) => {
    const g = GERICHTE[i], vor = DAVOR.exec(s.slice(0, a))?.[1] || '', nach = DANACH.exec(s.slice(b).replace(/^(s|n|en)(?= )/, ''))?.[1] || '', x = vor || nach;
    if (/^(ohne|kein|light|zero)/.test(vor) || /^(ohne|light|zero)/.test(nach)) return [];
    return [{ i, s: x.startsWith('halb') ? g.eigene ? g.std : 0 : x.startsWith('klein') ? Math.max(0, g.std - 1) : x.startsWith('gross') ? Math.min(g.st.length - 1, g.std + 1) : g.std }];
  }).filter((x, n, alle) => alle.findIndex(y => y.i === x.i) === n);
}

/* ---------- Text für die KI ---------- */
export const PORTION = [[-1, 'kleiner'], [0, 'normal'], [1, 'größer']];
export function text({ was = '', gr = 0, foto = false } = {}) {
  const w = String(was).replace(/`{3,}/g, '´').trim().slice(0, 1000);
  return [
    'Ich habe auswärts gegessen. Schätz mir bitte die Nährwerte so genau wie möglich.',
    w ? `Das gab es: ${w}` : 'Was es gab, siehst du auf dem Foto.',
    `Die Portion war ${{ '-1': 'kleiner als üblich, etwa ein Viertel weniger', 0: 'normal groß', 1: 'größer als üblich, etwa ein Viertel mehr' }[gr]}. ${foto ? 'Ein Foto schicke ich mit, daran erkennst du Zutaten und Menge. Sind es zwei Fotos, zeigt das zweite den Rest, den ich nicht gegessen habe.' : 'Ein Foto habe ich nicht.'}`,
    ['So gehst du vor:',
      'Zerlege alles in einzelne Zutaten mit Gramm, fertig zubereitet, so wie es auf dem Teller lag. Getränke gehören dazu, 1 ml zählt als 1 g.',
      'Nimm die Mengen, die in Restaurant oder Imbiss in Deutschland üblich sind, nicht die von zu Hause.',
      'Vergiss Fett und Soßen nicht. Bratfett, Öl, Butter, Käse, Dressing und Soßen sind eigene Zutaten, in der Menge, die ein Restaurant wirklich nimmt.',
      'Setz Fleisch, Fisch und andere Eiweißquellen nicht zu klein an, das passiert bei Fotos leicht.', // Li 2026: Alle acht Modelle lagen beim Eiweiß zu niedrig
      'Ist es von einer Kette und du kennst die offiziellen Nährwerte sicher, nimm sie und schreib bei der Zutat "offiziell": true dazu. Sonst schätze und erfinde keine offiziellen Werte.',
      'Schätze die Mitte, also weder extra viel noch extra wenig.',
      'Stell mir höchstens eine kurze Rückfrage, und nur, wenn das Ergebnis sonst weit danebenliegt. Sonst nimm das Übliche an.',
      'Benenne Zutaten so, wie sie in deutschen Nährwerttabellen stehen, zum Beispiel "Weizenfladenbrot" oder "Hähnchen Brustfilet gebraten".',
      'Gib alles je 100 g an. Prüf dabei, ob die Kalorien zu Eiweiß, Kohlenhydraten und Fett passen. Kennst du Zucker, Ballaststoffe, Salz oder gesättigte Fettsäuren nicht, lass das Feld weg und schreib nicht 0.',
      'Bist du dir bei einer Zutat unsicher, schreib "unsicher": true dazu. Bei "unsicherheit_prozent" steht, wie weit die Kalorien zusammen danebenliegen können. Sei ehrlich, ohne Waage sind 20 bis 40 normal.',
      'Bei "name" steht ein kurzer Name für mein Tagebuch, höchstens 40 Zeichen.'].join('\n- '),
    'Schreib über den Block höchstens drei kurze Sätze: was du angenommen hast und was am unsichersten ist.',
    `${EIN_BLOCK}\n${block({ typ: 'teller', name: 'Reis mit Gemüse', unsicherheit_prozent: 30, zutaten: [{ name: 'Reis gekocht', gramm: 180, kcal_100: 117, eiweiss_100: 3.3, kh_100: 24.8, zucker_100: 0.1, fett_100: 0.4, gesaettigt_100: 0.1, ballaststoffe_100: 0.6, salz_100: 0.02 }, { name: 'Rapsöl', gramm: 10, kcal_100: 900, eiweiss_100: 0, kh_100: 0, fett_100: 100, unsicher: true }] })}`,
  ].join('\n\n');
}

/* ---------- Antwort lesen ---------- */
// Freiwillige Angaben im Datenblock. Ohne Waage glaubt die App keiner Schätzung, die genauer sein will als 15 %.
export function ausBlock(o, gewogen = false) {
  // Bei „20 bis 30“ zählt die größere Zahl, 0,3 heißt 30 %
  const zahlen = (String(o?.unsicherheit_prozent ?? '').match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.'))), roh = Math.max(0, ...zahlen) * (zahlen.every(x => x < 1) ? 100 : 1), name = typeof o?.name === 'string' ? o.name.replace(/\s+/g, ' ').trim().slice(0, 50) : '';
  return { name, ca: roh > 0 ? Math.round(Math.min(60, Math.max(15, roh))) : gewogen ? 15 : VORGABE };
}
// Steht im eingefügten Text noch der eigene Auftrag, zählt nur, was danach kommt. Sonst käme das Beispiel daraus ins Tagebuch.
export function ohneAuftrag(t) {
  const i = t.lastIndexOf(EIN_BLOCK); if (i < 0) return t;
  const r = t.slice(i + EIN_BLOCK.length); let n = 0;
  for (let j = r.indexOf('{'); j >= 0 && j < r.length; j++) if (r[j] === '{') n++; else if (r[j] === '}' && !--n) return r.slice(j + 1).replace(/^\s*```/, '');
  return '';
}
