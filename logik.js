// Reine Rechenlogik ohne Oberfläche. Wird auch von den Tests benutzt.

/* ---------- Datum ---------- */
export const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const zz = n => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${zz(d.getMonth() + 1)}-${zz(d.getDate())}`;
export const vonIso = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t, 12); };
export const plus = (s, n) => { const d = vonIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const wtag = s => (vonIso(s).getDay() + 6) % 7;
export const montag = s => plus(s, -wtag(s));
export const abstand = (a, b) => Math.round((vonIso(b) - vonIso(a)) / 864e5);
export const tagMonat = s => { const d = vonIso(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
export const langDatum = s => { const d = vonIso(s); return `${TAGE[wtag(s)]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`; };
export function relativ(s, heute = iso()) {
  const n = abstand(s, heute);
  if (n === 0) return 'heute'; if (n === 1) return 'gestern'; if (n === -1) return 'morgen';
  if (n > 1 && n < 7) return `vor ${n} Tagen`;
  return `am ${tagMonat(s)}${s.slice(0, 4) !== heute.slice(0, 4) ? s.slice(0, 4) : ''}`;
}

/* ---------- Zahlen ---------- */
export function zahl(t) {
  if (typeof t === 'number') return t;
  const s = String(t ?? '').trim().replace(/\s/g, '').replace(',', '.');
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
}
const formate = {};
export const fmt = (n, d = 0) => n == null || Number.isNaN(n) ? '–'
  : (formate[d] ||= new Intl.NumberFormat('de-DE', { maximumFractionDigits: d })).format(n);
const summe = a => a.reduce((x, y) => x + y, 0);
const mittel = a => a.length ? summe(a) / a.length : NaN;
export const runde = (n, s) => Math.round(n / s) * s;

/* ---------- Training ---------- */
// Geschätztes Maximalgewicht nach Epley, nur für den Vergleich mit sich selbst gedacht
export const e1rm = (kg, w) => w <= 0 ? 0 : w === 1 ? kg : kg * (1 + w / 30);

export function koerpergewichtAm(gewichte, datum) {
  let bester = null;
  for (const g of gewichte) if (bester == null || Math.abs(abstand(g.d, datum)) < Math.abs(abstand(bester.d, datum))) bester = g;
  return bester ? bester.kg : null;
}

// Vergleichswert eines Satzes je Geräteart
export function satzWert(u, s, kg) {
  if (!s.ok || !(s.w > 0)) return null;
  switch (u.art) {
    case 'zeit': return { v: s.w, e: 's' };
    case 'cardio': return { v: s.w, e: 'min' };
    case 'zusatz': return kg ? { v: e1rm(kg + (s.kg || 0), s.w), e: 'kg' } : { v: s.w, e: 'Wdh.' };
    case 'hilfe': return kg ? { v: e1rm(Math.max(1, kg - (s.kg || 0)), s.w), e: 'kg' } : null;
    default: return s.kg > 0 ? { v: e1rm(s.kg, s.w), e: 'kg' } : null;
  }
}

export const sortiert = ws => [...ws].filter(w => w.ende).sort((a, b) => a.datum === b.datum ? (a.start || 0) - (b.start || 0) : a.datum < b.datum ? -1 : 1);

export function verlauf(ws, u, gewichte = []) {
  const p = [];
  for (const w of sortiert(ws)) {
    const e = w.ueb.find(x => x.id === u.id); if (!e) continue;
    const kg = koerpergewichtAm(gewichte, w.datum);
    let best = null, satz = null;
    for (const s of e.saetze) { const r = satzWert(u, s, kg); if (r && (!best || r.v > best.v)) { best = r; satz = s; } }
    if (best) p.push({ d: w.datum, v: best.v, e: best.e, satz, saetze: e.saetze.filter(s => s.ok), start: !!w.start0 });
  }
  const e = p.length ? p[p.length - 1].e : 'kg';
  return p.filter(x => x.e === e);
}

export function aenderung(punkte) {
  if (punkte.length < 2) return null;
  const n = Math.min(2, Math.floor(punkte.length / 2));
  const a = mittel(punkte.slice(0, n).map(x => x.v)), b = mittel(punkte.slice(-n).map(x => x.v));
  return a > 0 ? (b / a - 1) * 100 : null;
}

export function letztes(ws, id, ohne) {
  const l = sortiert(ws);
  for (let i = l.length - 1; i >= 0; i--) {
    if (l[i].id === ohne) continue;
    const e = l[i].ueb.find(x => x.id === id);
    const s = e?.saetze.filter(x => x.ok && x.w > 0);
    if (s?.length) return { datum: l[i].datum, saetze: s, start: !!l[i].start0 };
  }
  return null;
}

// Doppelte Steigerung: erst Wiederholungen bis zur Obergrenze, dann Gewicht
export function vorschlag(u, p, l) {
  if (!l) return { saetze: Array.from({ length: p.s }, () => ({ kg: null, w: p.von })), mehr: false, neu: true };
  const s = l.saetze, zeitArt = u.art === 'zeit' || u.art === 'cardio';
  const geschafft = !l.start && s.length >= p.s && s.every(x => x.w >= p.bis);
  const max = Math.max(...s.map(x => x.kg || 0));
  if (geschafft && u.schritt > 0 && !zeitArt) {
    const neu = u.art === 'hilfe' ? Math.max(0, Math.min(...s.map(x => x.kg || 0)) - u.schritt) : max + u.schritt;
    const gleich = u.art === 'hilfe' && neu === Math.min(...s.map(x => x.kg || 0));
    return { saetze: Array.from({ length: p.s }, () => ({ kg: neu, w: gleich ? p.bis : p.von })), mehr: !gleich, neu: false };
  }
  return { saetze: Array.from({ length: p.s }, (_, i) => { const q = s[Math.min(i, s.length - 1)]; return { kg: q.kg, w: q.w }; }), mehr: false, neu: false };
}

export function volumen(ws, von, bis, map) {
  const v = {};
  for (const w of ws) {
    if (!w.ende || w.start0 || w.datum < von || w.datum > bis) continue;
    for (const e of w.ueb) {
      const u = map.get(e.id); if (!u) continue;
      const n = e.saetze.filter(s => s.ok && s.w > 0).length;
      for (const m of u.prim) v[m] = (v[m] || 0) + n;
      for (const m of u.sek) v[m] = (v[m] || 0) + n * 0.5;
    }
  }
  return v;
}
export function volumenPlan(plan, map) {
  const v = {};
  for (const t of plan.tage) for (const p of t.ueb) {
    const u = map.get(p.id); if (!u) continue;
    for (const m of u.prim) v[m] = (v[m] || 0) + p.s;
    for (const m of u.sek) v[m] = (v[m] || 0) + p.s * 0.5;
  }
  return v;
}
export const tonnage = (w, map) => summe(w.ueb.map(e => {
  const u = map.get(e.id); if (!u || ['zeit', 'cardio', 'hilfe', 'zusatz'].includes(u.art)) return 0;
  const f = u.art === 'seite' || u.art === 'hantel' ? 2 : 1;
  return summe(e.saetze.filter(s => s.ok).map(s => (s.kg || 0) * f * (s.w || 0)));
}));

// Termine einer Woche. versch: { 'JJJJ-MM-TT|tagId': 'JJJJ-MM-TT' oder 'aus' }, Schlüssel ist der Montag
export function termine(plan, versch, mo) {
  return plan.tage.map(t => {
    const v = versch[`${mo}|${t.id}`];
    return { t, id: t.id, datum: v && v !== 'aus' ? v : plus(mo, t.wtag), aus: v === 'aus', verlegt: !!v && v !== 'aus' };
  }).sort((a, b) => a.datum < b.datum ? -1 : a.datum > b.datum ? 1 : 0);
}
export function erledigt(ws, tagId, mo) {
  const so = plus(mo, 6);
  return ws.find(w => w.ende && !w.start0 && w.tag === tagId && w.datum >= mo && w.datum <= so) || null;
}

const SCHEIBEN = [25, 20, 15, 10, 5, 2.5, 1.25];
export function scheiben(kg) {
  const l = []; let r = Math.max(0, kg || 0);
  for (const s of SCHEIBEN) while (r >= s - 1e-9) { l.push(s); r -= s; }
  return { l, rest: Math.round(r * 100) / 100 };
}
export function jeSeite(u, kg, stange) {
  if (u.art === 'seite') return kg;
  if (stange) return Math.max(0, (kg - stange) / 2);
  return null;
}

/* ---------- Körpergewicht ---------- */
export function glatt(gewichte) {
  const g = [...gewichte].sort((a, b) => a.d < b.d ? -1 : 1);
  return g.map(x => { const f = g.filter(y => { const n = abstand(y.d, x.d); return n >= 0 && n < 7; }); return { d: x.d, kg: x.kg, m: mittel(f.map(y => y.kg)) }; });
}

/* ---------- Kalorienziel ---------- */
export const ALLTAG = { sitzend: ['Meist sitzend', 1.5], gemischt: ['Viel auf den Beinen', 1.65], schwer: ['Körperlich harte Arbeit', 1.8] };
export function ziele(p) {
  const { g, kg, cm, alter, alltag, ziel } = p;
  if (![kg, cm, alter].every(x => x > 0) || !ALLTAG[alltag]) return null;
  const jung = alter < 18;
  // Erwachsene: Mifflin-St Jeor. 10 bis 17 Jahre: Schofield
  const grund = jung ? (g === 'w' ? 13.384 * kg + 692.6 : 17.686 * kg + 658.2)
    : 10 * kg + 6.25 * cm - 5 * alter + (g === 'w' ? -161 : 5);
  const umsatz = grund * ALLTAG[alltag][1];
  const z = jung && ziel === 'weniger' ? 'halten' : ziel;
  let kcal = z === 'mehr' ? umsatz * 1.1 : z === 'weniger' ? Math.max(umsatz * 0.85, grund * 1.2) : umsatz;
  kcal = runde(kcal, 10);
  const m = cm / 100, ref = kg / (m * m) > 30 ? 27 * m * m : kg;
  const e = runde(ref * (z === 'mehr' ? 1.8 : z === 'weniger' ? 2 : 1.6), 5);
  const f = runde(Math.max(ref * 0.9, kcal * 0.25 / 9), 5);
  const k = Math.max(0, runde((kcal - e * 4 - f * 9) / 4, 5));
  return { kcal, e, k, f, grund: Math.round(grund), umsatz: Math.round(umsatz), jung, angepasst: z !== ziel };
}

/* ---------- Lebensmittel ---------- */
export const naehr = (p, g) => { const f = g / 100; return { kcal: (p.kcal || 0) * f, e: (p.e || 0) * f, k: (p.k || 0) * f, f: (p.f || 0) * f }; };
export const addiere = l => l.reduce((a, x) => ({ kcal: a.kcal + x.kcal, e: a.e + x.e, k: a.k + x.k, f: a.f + x.f }), { kcal: 0, e: 0, k: 0, f: 0 });

export const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss')
  .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9.%]+/g, ' ').trim();

const ALIAS = Object.fromEntries(Object.entries({
  nudeln: 'teigwaren|nudeln', nudel: 'teigwaren|nudel', spaghetti: 'teigwaren', penne: 'teigwaren', pasta: 'teigwaren', vollkornnudeln: 'vollkornteigwaren',
  brokkoli: 'broccoli', hüttenkäse: 'körniger frischkäse', apfelschorle: 'fruchtsaftschorle apfel', hafermilch: 'haferdrink', sojamilch: 'sojadrink',
  mandelmilch: 'mandeldrink', marmelade: 'konfitüre', nutella: 'nuss nougat creme', cola: 'colagetränk|cola', ei: 'hühnerei', eier: 'hühnerei', eiweiß: 'eiklar|eiweiß',
  rinderhack: 'rind hackfleisch', rinderhackfleisch: 'rind hackfleisch', hackfleisch: 'hackfleisch', kartoffelbrei: 'kartoffelpüree', harzer: 'sauermilchkäse',
  putenbrust: 'pute brust|putenbrust', truthahn: 'pute', möhren: 'karotte', möhre: 'karotte', karotten: 'karotte', pommes: 'pommes frites', wrap: 'weizentortilla', wraps: 'weizentortilla',
  naturjoghurt: 'joghurt mild', semmel: 'weizenbrötchen', brötchen: 'brötchen', räucherlachs: 'lachs geräuchert', sahne: 'schlagsahne|sahne', kochschinken: 'kochschinken',
  hähnchen: 'hähnchen|huhn', huhn: 'huhn|hähnchen', garnelen: 'garnele', shrimps: 'garnele', süßkartoffel: 'süßkartoffel', chiasamen: 'chia samen', olivenoel: 'olivenöl',
}).map(([a, b]) => [norm(a), b.split('|').map(x => norm(x).split(' '))]));

const ABZUG = { X: 1.3, Y: 1.3, R: 0.5, S: 0.5, D: 0.4 };
export function index(liste) {
  return liste.map(x => { const n = norm(x.n); return { x, n, w: n.split(' '), z: n.replace(/ /g, '') }; });
}
function trifft(e, t) {
  if (e.w.includes(t)) return 0;
  if (e.w.some(w => w.startsWith(t))) return 0.6;
  if (e.z.startsWith(t)) return 0.6;
  if (t.length >= 3 && (e.n.includes(t) || e.z.includes(t))) return 2;
  return null;
}
const stamm = t => [t, ...['en', 'n', 'e', 's', 'er'].filter(x => t.length - x.length >= 3 && t.endsWith(x)).map(x => t.slice(0, -x.length))];
export function suche(idx, frage, max = 40) {
  const ts = norm(frage).split(' ').filter(t => t && !['mit', 'und', 'im', 'in', 'aus', 'der', 'die', 'das', 'ohne'].includes(t));
  if (!ts.length) return [];
  const treffer = [];
  for (const e of idx) {
    let p = 0, ok = true;
    for (const t of ts) {
      let b = null;
      for (const s of stamm(t)) { const r = trifft(e, s); if (r != null && (b == null || r < b)) b = r; }
      for (const alt of ALIAS[t] || []) { const rs = alt.map(a => trifft(e, a)); if (rs.every(r => r != null)) { const r = summe(rs) / rs.length; if (b == null || r < b) b = r; } }
      if (b == null) { ok = false; break; }
      p += b;
    }
    if (!ok) continue;
    if (stamm(ts[0]).some(s => e.w[0].startsWith(s)) || (ALIAS[ts[0]] || []).some(a => e.w[0].startsWith(a[0]))) p -= 0.8;
    p += e.n.length / 45;
    if (e.x.c && !e.x.eigen) p += ABZUG[e.x.c[0]] || 0;
    if (/tiefgefroren/.test(e.n)) p += 0.5; if (/konserve|pulver|trocken/.test(e.n)) p += 0.4;
    if (e.x.bonus) p -= e.x.bonus;
    treffer.push([p, e.x]);
  }
  const da = new Set(), l = [];
  for (const [, x] of treffer.sort((a, b) => a[0] - b[0])) {
    const s = x.c || x.id; if (da.has(s)) continue;
    da.add(s); l.push(x); if (l.length >= max) break;
  }
  return l;
}

/* ---------- Barcode und Open Food Facts ---------- */
export function eanOk(c) {
  if (!/^(\d{8}|\d{12,14})$/.test(c)) return false;
  const z = [...c].map(Number), p = z.pop();
  const s = z.reverse().reduce((a, n, i) => a + n * (i % 2 ? 1 : 3), 0);
  return (10 - s % 10) % 10 === p;
}
export function offProdukt(p, code) {
  if (!p) return null;
  const n = p.nutriments || {}, w = k => { const v = Number(n[`${k}_100g`]); return n[`${k}_100g`] !== '' && n[`${k}_100g`] != null && Number.isFinite(v) && v >= 0 ? v : null; };
  let kcal = w('energy-kcal'); if (kcal == null) { const kj = w('energy-kj') ?? w('energy'); if (kj != null) kcal = kj / 4.184; }
  const name = String(p.product_name_de || p.product_name || '').trim().slice(0, 120);
  const marke = (Array.isArray(p.brands) ? p.brands.map(b => String(b).replace(/^[a-z]{2}:/, '').replace(/[_-]+/g, ' ')).sort((a, b) => b.length - a.length)[0] || '' : String(p.brands || '').split(',')[0]).trim().slice(0, 60);
  const werte = { kcal: kcal == null ? null : Math.round(kcal), e: w('proteins'), k: w('carbohydrates'), f: w('fat'), b: w('fiber'), z: w('sugars'), s: w('salt') };
  const einheit = /\b(ml|cl|l|liter)\b/i.test(String(p.quantity || '').replace(/(\d)([a-z])/gi, '$1 $2')) || /ml/i.test(p.product_quantity_unit || '') ? 'ml' : 'g';
  const pg = Number(p.serving_quantity), ganz = Number(p.product_quantity);
  return {
    code: String(p.code || code || ''), n: name, marke, p: werte, einheit,
    pg: pg > 0 && pg < 2000 ? pg : null, ganz: ganz > 0 && ganz < 5000 ? ganz : null,
    voll: !!name && ['kcal', 'e', 'k', 'f'].every(k => werte[k] != null),
  };
}
// Passen Kalorien und Nährstoffe zusammen? Fängt Tippfehler in der offenen Datenbank ab.
export function stimmig(p) {
  if ([p.kcal, p.e, p.k, p.f].some(x => x == null)) return true;
  if (p.e + p.k + p.f > 105 || p.kcal > 930) return false;
  const r = p.e * 4 + p.k * 4 + p.f * 9 + (p.b || 0) * 2;
  return Math.abs(r - p.kcal) <= Math.max(35, p.kcal * 0.25);
}

/* ---------- Essensplan ---------- */
export function essensplan(ziel, vorlagen, map, stueck, start = 0) {
  const wahl = (k, i) => { const l = vorlagen[k]; return l[(i + start) % l.length]; }, tage = [];
  for (let i = 0; i < 7; i++) {
    const m = [['frueh', 'frueh', i], ['mittag', 'mittag', i], ['snack', 'snack', i], ['abend', 'abend', i + 1]];
    if (ziel.kcal >= 2500) m.splice(2, 0, ['snack', 'extra', i]);
    if (ziel.kcal >= 3300) m.push(['snack', 'extra', i + 2]);
    tage.push(skaliere(m.map(([mz, k, j]) => { const v = wahl(k, j); return { mz, k, n: v.n, t: v.t.map(([c, g, r]) => ({ c, g0: g, g, r })) }; }), ziel, map, stueck));
  }
  return { tage };
}
// Passt die Mengen an Kalorien und Eiweiß an, aber nur so weit, dass die Portionen normal bleiben
export function skaliere(mahl, ziel, map, stueck) {
  const s = { e: [0, 0], k: [0, 0], '': [0, 0] };
  for (const m of mahl) for (const t of m.t) { const x = naehr(map.get(t.c).p, t.g0); s[t.r][0] += x.kcal; s[t.r][1] += x.e; }
  const eng = (v, a, b) => Math.min(b, Math.max(a, v)), T = ziel.kcal - s[''][0], P = ziel.e - s[''][1], det = s.e[0] * s.k[1] - s.k[0] * s.e[1];
  let a = Math.abs(det) > 1 ? eng((T * s.k[1] - s.k[0] * P) / det, 0.75, 1.6) : 1, b = eng((T - a * s.e[0]) / (s.k[0] || 1), 0.55, 1.75);
  a = eng((T - b * s.k[0]) / (s.e[0] || 1), a, 1.6) > a && T - a * s.e[0] - b * s.k[0] > 40 ? eng((T - b * s.k[0]) / s.e[0], a, 1.6) : a;
  const rest = (ziel.kcal - s[''][0] - a * s.e[0] - b * s.k[0]) / ziel.kcal, c = rest < -0.02 || rest > 0.02 ? eng(1 + rest * ziel.kcal / (s[''][0] || 1), 0.7, 1.35) : 1;
  for (const m of mahl) for (const t of m.t) {
    const g = t.g0 * (t.r === 'e' ? a : t.r === 'k' ? b : c), st = stueck[t.c];
    t.g = st ? Math.max(st, runde(g, st)) : g >= 100 ? runde(g, 10) : Math.max(5, runde(g, 5));
  }
  return mahl;
}

/* ---------- Text von Claude oder CSV einlesen ---------- */
export function jsonAusText(text) {
  const s = String(text || '').replace(/^\uFEFF/, ''); const kandidaten = [];
  const block = /```(?:json)?\s*([\s\S]*?)```/i.exec(s); if (block) kandidaten.push(block[1]);
  const a = s.search(/[[{]/), e = Math.max(s.lastIndexOf('}'), s.lastIndexOf(']')); if (a >= 0 && e > a) kandidaten.push(s.slice(a, e + 1));
  for (const k of kandidaten) for (const v of [k, k.replace(/[“”„‟]/g, '"').replace(/[‘’‚]/g, "'").replace(/\u00a0/g, ' ').replace(/,\s*([}\]])/g, '$1')]) {
    try { const o = JSON.parse(v); if (o && typeof o === 'object') return o; } catch { /* nächster Versuch */ }
  }
  return null;
}
export function datumLesen(t, heute = iso()) {
  const s = String(t || '').trim(); let m, d;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) d = [m[1], m[2], m[3]];
  else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(s))) d = [m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]];
  else return null;
  const r = `${d[0]}-${zz(+d[1])}-${zz(+d[2])}`;
  return iso(vonIso(r)) === r && r >= '2000-01-01' && r <= heute ? r : null;
}
const text = (t, n = 80) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bereich = (v, a, b) => { const x = zahl(v); return x >= a && x <= b ? x : null; };

const VORRANG = ['lh', 'ma', 'ka', 'kh', 'hs', 'mp', 'kg', 'ca', 'ei'];
export function uebungFinden(name, alle, hilfe, voll) {
  const roh = String(name ?? '').trim(); if (alle.some(u => u.id === roh)) return roh;
  const sauber = t => norm(t).replace(/\./g, ' ').replace(/\s+/g, ' ').trim(), n = sauber(roh); if (!n) return null;
  const nachRang = l => l.sort((a, b) => VORRANG.indexOf(a.gruppe) - VORRANG.indexOf(b.gruppe))[0]?.id;
  const genau = alle.find(u => sauber(voll(u)) === n); if (genau) return genau.id;
  if (hilfe[n] && alle.some(u => u.id === hilfe[n])) return hilfe[n];
  const gleich = nachRang(alle.filter(u => sauber(u.name) === n)); if (gleich) return gleich;
  const wort = t => sauber(t).split(' ').filter(w => w.length > 2), a = new Set(wort(roh)); if (!a.size) return null;
  let best = null;
  for (const u of alle) {
    const b = new Set(wort(voll(u))), g = [...a].filter(w => b.has(w)).length;
    const j = Math.max(g / new Set([...a, ...b]).size, a.size >= 2 && g === a.size ? 0.6 + 0.3 / b.size : 0);
    if (j >= 0.6 && (!best || j > best[0])) best = [j, u.id];
  }
  return best ? best[1] : null;
}

export function leseAltdaten(o, finde, heute = iso()) {
  const r = { trainings: [], gewicht: [], neu: [], weg: 0 }, neu = new Set();
  for (const t of Array.isArray(o?.trainings) ? o.trainings : []) {
    const datum = datumLesen(t?.datum, heute); if (!datum) { r.weg++; continue; }
    const ueb = [];
    for (const u of Array.isArray(t.uebungen) ? t.uebungen : []) {
      const id = finde(u?.id) || finde(u?.name), name = text(u?.name || u?.id); if (!id && !name) { r.weg++; continue; }
      const saetze = [];
      for (const s of Array.isArray(u.saetze) ? u.saetze : []) {
        const w = bereich(s?.wdh ?? s?.w ?? s?.sekunden ?? s?.minuten, 1, 3600), kg = s?.kg == null || s.kg === '' ? 0 : bereich(s.kg, 0, 1000);
        if (w == null || kg == null) { r.weg++; continue; }
        saetze.push({ kg, w: Math.round(w), ok: true });
      }
      if (!saetze.length) continue;
      if (!id) neu.add(name);
      ueb.push({ id: id || null, name, saetze });
    }
    if (ueb.length) r.trainings.push({ datum, name: text(t.name || 'Training', 50), ueb });
  }
  for (const g of Array.isArray(o?.gewicht) ? o.gewicht : []) {
    const d = datumLesen(g?.datum, heute), kg = bereich(g?.kg, 25, 300);
    if (d && kg) r.gewicht.push({ d, kg }); else r.weg++;
  }
  r.neu = [...neu];
  return r;
}
// Zeilen: Datum; Übung; kg; Wiederholungen
export function csvAltdaten(t) {
  const tage = new Map();
  for (const z of String(t || '').split(/\r?\n/)) {
    if (!z.trim()) continue;
    const s = z.includes(';') ? z.split(';') : z.includes('\t') ? z.split('\t') : z.split(',');
    if (s.length < 4 || !/\d/.test(s[0])) continue;
    const d = s[0].trim(), n = s[1].trim(); if (!tage.has(d)) tage.set(d, new Map());
    const u = tage.get(d); if (!u.has(n)) u.set(n, []); u.get(n).push({ kg: s[2], wdh: s[3] });
  }
  if (!tage.size) return null;
  return { typ: 'altdaten', trainings: [...tage].map(([datum, u]) => ({ datum, name: 'Training', uebungen: [...u].map(([name, saetze]) => ({ name, saetze })) })) };
}
export function lesePlan(o, finde) {
  const tage = [], neu = new Set(), frei = new Set([0, 1, 2, 3, 4, 5, 6]);
  for (const t of (Array.isArray(o?.tage) ? o.tage : []).slice(0, 7)) {
    const roh = norm(t?.wochentag); let w = TAGE.findIndex(x => norm(x) === roh); if (w < 0) w = KURZ.findIndex(x => norm(x) === roh);
    if (w < 0) w = [...frei][0] ?? 0; frei.delete(w);
    const ueb = [];
    for (const u of (Array.isArray(t?.uebungen) ? t.uebungen : []).slice(0, 20)) {
      const id = finde(u?.id) || finde(u?.name), name = text(u?.name || u?.id); if (!id && !name) continue;
      const s = Math.round(bereich(u.saetze, 1, 10) ?? 3), von = Math.round(bereich(u.wdh_von, 1, 3600) ?? 8), bis = Math.max(von, Math.round(bereich(u.wdh_bis, 1, 3600) ?? von + 4));
      if (!id) neu.add(name);
      ueb.push({ id: id || null, name, s, von, bis, p: Math.round(bereich(u.pause_s, 0, 600) ?? 90) });
    }
    if (ueb.length) tage.push({ name: text(t.name || TAGE[w], 40), wtag: w, ueb });
  }
  return { tage, neu: [...neu] };
}
export function leseZutaten(l) {
  const r = [];
  for (const z of (Array.isArray(l) ? l : []).slice(0, 40)) {
    const n = text(z?.name), g = bereich(z?.gramm, 0.5, 5000); if (!n || g == null) continue;
    const p = { kcal: bereich(z.kcal_100, 0, 930), e: bereich(z.eiweiss_100, 0, 100), k: bereich(z.kh_100, 0, 100), f: bereich(z.fett_100, 0, 100) };
    r.push({ n, g: Math.round(g), p: Object.values(p).every(v => v != null) ? p : null });
  }
  return r;
}
export function leseEssensplan(o) {
  const tage = Array.from({ length: 7 }, () => []), MZ = { fruhstuck: 'frueh', mittagessen: 'mittag', mittag: 'mittag', abendessen: 'abend', abend: 'abend', snack: 'snack', snacks: 'snack' };
  (Array.isArray(o?.tage) ? o.tage : []).slice(0, 7).forEach((t, i) => {
    const w = TAGE.findIndex(x => norm(x) === norm(t?.wochentag)), ziel = tage[w >= 0 ? w : i];
    for (const m of (Array.isArray(t?.mahlzeiten) ? t.mahlzeiten : []).slice(0, 8)) {
      const z = leseZutaten(m?.zutaten); if (z.length) ziel.push({ mz: MZ[norm(m.mahlzeit)] || 'snack', n: text(m.name || m.mahlzeit), t: z });
    }
  });
  return tage.some(t => t.length) ? tage : null;
}
