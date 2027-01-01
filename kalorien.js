// Mitlernende Kalorien: Verbrauch aus Essen und Gewichtstrend schätzen, Ziel wöchentlich anpassen.
import { plus, abstand, fmt, wtag, TAGE, umsatzTeile, istBaby } from './logik.js';
import { eiweiss } from './jung.js';

export const MODI = {
  reko: { name: 'Rekomposition', kurz: 'Gewicht halten, Muskeln aufbauen, Fett langsam senken', faktor: 0, eiweiss: 2.0 },
  aufbau: { name: 'Aufbau', kurz: 'Langsam zunehmen, etwa ein halbes bis anderthalb Kilo im Monat', faktor: 0.08, eiweiss: 1.8 },
  halten: { name: 'Halten', kurz: 'Gewicht und Form bleiben, wie sie sind', faktor: 0, eiweiss: 1.8 },
  abnehmen: { name: 'Abnehmen', kurz: 'Cut: Fett verlieren und Muskeln behalten', faktor: -0.2, eiweiss: 2.2 },
};
const mittel = l => l.reduce((a, b) => a + b, 0) / l.length, r10 = x => Math.round(x / 10) * 10, r5 = x => Math.round(x / 5) * 5, klemme = (x, a, b) => Math.min(b, Math.max(a, x));
const KCAL_KG = 7700;
// Beim Abnehmen 20 %, aber nie mehr als MINUS_MAX. Das ergibt etwa ein halbes Prozent vom Körpergewicht pro Woche. Ab 65 bleibt es kleiner, damit Muskeln und Kraft bleiben.
// Aufbau: Wer noch nicht lange trainiert, baut schneller auf und bekommt 10 % dazu, Geübte 8 % (Iraki 2019 und Helms 2023: 5 bis 20 %, mit mehr Erfahrung weniger). geuebt fehlt: 8 %.
export const faktor = (modus, alter, geuebt) => modus === 'abnehmen' && alter >= 65 ? -0.15 : modus === 'aufbau' && geuebt === false && alter >= 18 && alter < 65 ? 0.1 : MODI[modus].faktor;
export const MINUS_MAX = 500;
// Umgekehrt: Welcher Verbrauch steckt hinter einem Ziel, das jemand von Hand einträgt?
export const verbrauchAus = (kcal, modus, alter, geuebt) => modus === 'abnehmen' ? Math.min(kcal / (1 + faktor(modus, alter)), kcal + MINUS_MAX) : kcal / (1 + faktor(modus, alter, geuebt));
// Solange der Verbrauch nur geschätzt ist, rechnet die App beim Abnehmen mit 5 % weniger. Die Formel liegt bei jedem etwas anders, und beim Eintragen wird fast immer etwas vergessen.
// Ohne das wäre in einer Simulation etwa jeder Dritte, der beim Eintragen 12 % vergisst, in den ersten drei Wochen im Überschuss. Damit ist es jeder Siebte. Sobald genug gemessen ist, fällt der Abzug weg.
// Bei Rekomposition gilt er auch, sonst nimmt am Anfang zu, wer etwas vergisst. Ein kleines Minus schadet dort nicht. Beim Aufbau gilt er nicht, da soll das Gewicht ja steigen.
const GRENZE_SD = 200, PUFFER = 0.05;

// Startwert, solange noch Daten fehlen: Formel aus Größe, Gewicht, Alter, Schritten und Trainings
export const formel = p => p && umsatzTeile(p)?.umsatz || null;

/* ---------- Verbrauch ---------- */
// tage: [{ d, kcal }], gewichte: [{ d, kg }], wechsel: Tage, an denen die Phase gewechselt hat. Mischt Startwert und Messung nach ihrer Unsicherheit.
export function verbrauch({ tage, gewichte, start, startSd = 250, heute, fenster = 35, wechsel = [] }) {
  const ab = plus(heute, -fenster), t = tage.filter(x => x.d >= ab && x.d < heute && x.kcal > 0), med = t.length ? [...t].sort((a, b) => a.kcal - b.kcal)[Math.floor(t.length / 2)].kcal : 0;
  // Tippfehler wie 27 statt 72 kg oder 9.000 statt 900 kcal zählen nicht. Echte Schwankungen sind viel kleiner.
  const voll = t.filter(x => x.kcal >= Math.max(800, med * 0.5) && !(t.length > 2 && x.kcal > med * 2.5)), g0 = gewichte.filter(x => x.d >= plus(ab, -3) && x.d <= heute).sort((a, b) => a.d < b.d ? -1 : 1);
  const mitte = g0.length > 2 ? [...g0].sort((a, b) => a.kg - b.kg)[Math.floor(g0.length / 2)].kg : 0, g = mitte ? g0.filter(x => Math.abs(x.kg / mitte - 1) <= 0.08) : g0;
  const aus = { kcal: start || null, sd: startSd, einnahme: voll.length ? mittel(voll.map(x => x.kcal)) : null, gegessen: voll.length ? mittel(voll.map(x => x.ess ?? x.kcal)) : null, tage: voll.length, wiegen: g.length, woche: g.filter(x => abstand(x.d, heute) < 8).length, kgWoche: null, gemessen: null };
  if (voll.length >= 7 && g.length >= 3 && abstand(g[0].d, g[g.length - 1].d) >= 7) {
    const m = aus.einnahme, isst = new Map(voll.map(a => [abstand(ab, a.d), a.kcal])), p = g.map(a => ({ x: abstand(ab, a.d), kg: a.kg })), w = wechsel.map(d => abstand(ab, d)).filter(x => x > -7 && x <= fenster).sort((a, b) => a - b);
    // Was an einzelnen Tagen mehr oder weniger gegessen wurde, steckt schon im Gewicht und wird herausgerechnet
    const mehr = [0]; for (let i = -3; i <= fenster; i++) mehr.push(mehr[mehr.length - 1] + (isst.has(i) ? isst.get(i) - m : 0)); for (const a of p) a.y = a.kg - mehr[a.x + 3] / KCAL_KG;
    // Nach einem Phasenwechsel ändert sich erst das Wasser: diese Woche zählt nicht, davor und danach wird getrennt gerechnet
    const teile = [...w, 99].map((bis, i) => p.filter(a => a.x < bis && (!i || a.x >= w[i - 1] + 7))), trend = (l, k) => { let xx = 0, xy = 0; for (const q of l) if (q.length > 1) { const mx = mittel(q.map(a => a.x)), my = mittel(q.map(a => a[k])); for (const a of q) { xx += (a.x - mx) ** 2; xy += (a.x - mx) * (a[k] - my); } } return { xx, b: xx ? xy / xx : 0 }; };
    const { xx, b } = trend(teile, 'y'), neu = teile.at(-1), lang = q => q.length > 2 && q.at(-1).x - q[0].x >= 7;
    aus.kgWoche = lang(neu) ? trend([neu], 'kg').b * 7 : w.length ? null : trend([p], 'kg').b * 7;
    if (teile.some(lang)) {
      const sdE = Math.sqrt(mittel(voll.map(a => (a.kcal - m) ** 2))) / Math.sqrt(voll.length), sd = Math.hypot(0.6 / Math.sqrt(xx) * KCAL_KG, sdE, 100); aus.gemessen = m - b * KCAL_KG; aus.sdGemessen = sd;
      if (start) { const w0 = 1 / startSd ** 2, w1 = 1 / sd ** 2; aus.kcal = (start * w0 + aus.gemessen * w1) / (w0 + w1); aus.sd = 1 / Math.sqrt(w0 + w1); } else { aus.kcal = aus.gemessen; aus.sd = sd; }
    }
  }
  aus.sicher = aus.sd < 130 ? 'gut' : aus.sd < 190 ? 'mittel' : 'niedrig';
  return aus;
}

// Tage, ab denen sich erst das Wasser im Körper ändert: neue Phase, erstes Abnehmen oder Aufbauen, Start mit Kreatin. Beim Halten und bei Rekomposition ändert der Start nichts.
const mitWasser = m => m === 'abnehmen' || m === 'aufbau', TAG = /^\d{4}-\d\d-\d\d$/, phasenVon = e => Array.isArray(e.phasen) ? e.phasen : [];
export function wechselTage(e, suppl = []) {
  const p = phasenVon(e), start = !p.length && mitWasser(e.modus) ? [e.modusSeit] : [];
  return [...p.map(x => x?.d), ...start, ...suppl.filter(x => x.art === 'kreatin' || x.art === 'eigen' && /[kc]reatin/i.test(x.n)).map(x => (x.seit || '').slice(0, 10))].filter(d => TAG.test(d));
}
// Neue Phase in die Liste. Fehlt dort der Start der ersten Phase, kommt er mit hinein, sonst ginge er beim Wechsel verloren.
export function phasenDazu(e, m, heute) {
  const l = phasenVon(e), erst = !e.modus || !e.ziel && !e.modusSeit; if (erst) return mitWasser(m) ? [...l, { d: heute, m }] : l;
  return [...!l.length && mitWasser(e.modus) && e.modusSeit ? [{ d: e.modusSeit, m: e.modus }] : l, { d: heute, m }].slice(-60);
}

/* ---------- Welches Ziel galt wann? ---------- */
// e.ziele: [{ ab, kcal, e, k, f, modus }], nach Datum. Jeder Eintrag gilt ab seinem Tag bis zum nächsten, vor dem ersten gilt der erste.
const ZIELE_MAX = 200, ZIELWERTE = ['kcal', 'e', 'k', 'f'], gleichesZiel = (a, b) => !!a && a.modus === b.modus && ZIELWERTE.every(k => a[k] === b[k]), alsZiel = (ab, z, modus) => ({ ab, ...Object.fromEntries(ZIELWERTE.map(k => [k, z[k]])), ...(MODI[modus] ? { modus } : {}) });
export const zielePruefe = l => [...new Map((Array.isArray(l) ? l : []).filter(x => x && TAG.test(x.ab) && x.kcal > 0 && x.kcal <= 9999 && ZIELWERTE.every(k => Number.isFinite(x[k]) && x[k] >= 0)).map(x => [x.ab, alsZiel(x.ab, x, x.modus)])).values()].sort((a, b) => a.ab < b.ab ? -1 : 1).slice(-ZIELE_MAX);
// Daten von früher ohne Liste: Das Ziel von jetzt gilt ab zielSeit. Aus den Check-ins sind auch ältere Kalorien bekannt, der Unterschied geht wie beim Check-in in die Kohlenhydrate.
export function zieleAlt(e, check) {
  const z = e?.ziel; if (!(z?.kcal > 0)) return []; const p = phasenVon(e), modusAm = d => p.findLast(x => x?.d <= d)?.m || (p.length === 1 ? e.vorher : p.length ? '' : e.modus), m = new Map([[TAG.test(e.zielSeit) ? e.zielSeit : '2000-01-01', z]]);
  for (const c of Array.isArray(check?.liste) ? check.liste : []) if (TAG.test(c?.d) && c.kcal > 0 && c.d !== e.zielSeit) m.set(c.d, { ...z, kcal: c.kcal, k: Math.max(0, z.k + r5((c.kcal - z.kcal) / 4)) });
  const l = [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, x]) => alsZiel(d, x, modusAm(d))); if (l[0].ab === '2000-01-01' && l.length > 1) l.shift(); l[l.length - 1] = alsZiel(l.at(-1).ab, z, e.modus); return zielePruefe(l);
}
// Neues Ziel dazu. Mehrere Änderungen am selben Tag überschreiben sich, und wer zum Ziel davor zurückgeht, hinterlässt keinen Eintrag.
export function zieleDazu(l, z, modus, heute) {
  const neu = alsZiel(heute, z, modus); if (gleichesZiel(l.at(-1), neu)) return l;
  const vor = l.filter(x => x.ab < heute); return gleichesZiel(vor.at(-1), neu) ? vor : zielePruefe([...vor, neu]);
}
export const zielDamals = (l, d) => l?.findLast(x => x.ab <= d) || l?.[0] || null;
// Zusammenführen: a gewinnt, aus b kommt nur, was davor liegt
export const zieleZusammen = (a, b) => zielePruefe([...b.filter(x => !a.length || x.ab < a[0].ab), ...a]);

/* ---------- Halbe Tage und fehlende Wochentage ---------- */
// ok: Antworten auf „Hast du alles eingetragen?“ je Tag. 0 heißt ja. Sonst steht dort die Grenze in kcal: Solange der Tag darunter liegt, zählt er nicht beim Verbrauch.
export const HALB = 0.65;
export const zaehltNicht = (ok, d, kcal) => ok?.[d] > 0 && kcal < ok[d];
// Der jüngste der letzten drei Tage, der deutlich unter dem Üblichen liegt. Wer sein Ziel fast erreicht hat oder zuletzt zweimal „Ja“ gesagt hat, isst mit Absicht weniger und wird nicht gefragt.
export function halberTag({ tage, heute, ok = {}, frei = () => false, ziel = () => 0 }) {
  if (Object.entries(ok).filter(([d, x]) => !x && abstand(d, heute) <= 14).length > 1) return null;
  const l = tage.filter(x => x.kcal > 0 && x.d < heute && abstand(x.d, heute) <= 28 && !frei(x.d));
  for (let i = 1; i <= 3; i++) {
    const t = l.find(x => x.d === plus(heute, -i)), a = t && l.filter(x => x !== t && !zaehltNicht(ok, x.d, x.kcal)).map(x => x.kcal).sort((x, y) => x - y); if (!t || a.length < 7) continue;
    const grenze = Math.round((a[a.length - 1 >> 1] + a[a.length >> 1]) / 2 * HALB); if (t.kcal >= grenze || t.kcal >= ziel(t.d) * 0.85 && ziel(t.d) > 0) continue;
    return t.d in ok ? null : { d: t.d, kcal: t.kcal, grenze };
  }
  return null;
}
// Auch für Sicherungen: nur echte Tage der letzten 60 Tage
export const halbPruefe = (v, heute) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([d, x]) => TAG.test(d) && d <= heute && abstand(d, heute) <= 60 && x >= 0 && x <= 9999 && Number.isInteger(x))) : {};
// Wochentage, die in mindestens drei der letzten vier Wochen fehlen, während die anderen meistens da sind
export function fehltage({ hat, heute, erster, frei = () => false }) {
  const w = Array.from({ length: 7 }, () => [0, 0]); for (let i = 1; i <= 28; i++) { const d = plus(heute, -i); if (d >= erster && !frei(d)) { w[wtag(d)][1]++; if (!hat(d)) w[wtag(d)][0]++; } }
  const l = w.flatMap(([n], i) => n >= 3 ? [i] : []), rest = w.filter((_, i) => !l.includes(i)), summe = k => rest.reduce((a, x) => a + x[k], 0);
  return l.length && l.length < 4 && summe(1) >= 12 && summe(0) <= summe(1) / 4 ? l : [];
}
export function fehltageText(l) {
  if (!l.length) return ''; const n = l.map(i => `${TAGE[i].toLowerCase()}s`), t = l.join() === '5,6' ? 'am Wochenende' : n.length > 1 ? `${n.slice(0, -1).join(', ')} und ${n.at(-1)}` : n[0];
  return `${t[0].toUpperCase()}${t.slice(1)} ist beim Essen meist nichts oder nicht alles eingetragen. Isst du dann anders als sonst, schätzt die App deinen Verbrauch falsch. Eine grobe Schätzung hilft schon.`;
}

/* ---------- Zielwerte ---------- */
// Ab 65 raten Fachleute zu 1,0 bis 1,2 g Eiweiß je kg, mit Training zu 1,2 g oder mehr (PROT-AGE 2013, ESPEN 2014). Mehr als 1,5 g plant die App dort nicht.
export const AB65_EIWEISS = 1.5;
export function makros(kcal, kg, modus, jeKg = MODI[modus].eiweiss) {
  const e = r5(kg * jeKg), f = r5(Math.max(kg * 0.8, kcal * 0.25 / 9));
  return { kcal: Math.round(kcal), e, f, k: Math.max(50, r5((kcal - e * 4 - f * 9) / 4)) };
}
// Aufteilung des bisherigen Ziels behalten: Die Änderung geht in die Kohlenhydrate. Sie sind immer der Rest, sonst sammeln sich über Wochen Rundungsfehler an. Steigen die Kalorien, fällt der Fettanteil nicht unter 20 %. Wer selbst weniger gewählt hat, behält seinen Anteil, mindestens 16 %.
export function wieBisher(alt, kcal, kg, modus, jeKg = MODI[modus].eiweiss) {
  const a = alt.f * 9 / alt.kcal, f = Math.max(alt.f, Math.ceil(kcal * (a > 0.19 ? 0.2 : Math.max(0.16, a)) / 9 - 0.05)), k = r5((kcal - alt.e * 4 - f * 9) / 4), q = alt.e / kg;
  return q >= Math.min(1.5, jeKg - 0.1) && q <= 2.7 && k >= 80 ? { kcal: Math.round(kcal), e: alt.e, f, k } : makros(kcal, kg, modus, jeKg);
}
// Weniger nimmt die App nie als Ziel: Frauen 1.200 kcal, Männer 1.500. Unter 18 kein Defizit, etwas Luft bleibt, weil die Formel schwankt.
// Ohne größere Reserven am Körper (BMI unter 25 oder Körperfett im normalen Bereich) liegt die Grenze höher: Nach dem Training sollen für den Körper je kg fettfreie Masse 30 kcal (Frauen) oder 25 kcal (Männer) übrig bleiben.
// Darunter leiden auf Dauer Hormone, Knochen und Abwehr. Das sind Richtwerte, eine scharfe Grenze gibt es nicht (IOC 2023, Relative Energy Deficiency in Sport).
export const ENERGIE = { w: 30, m: 25 };
const schlank = p => p.kg / (p.cm / 100) ** 2 < 25 || p.kfa > 3 && p.kfa < kfaNormal(p.g, p.alter)[1], bedarf = p => ENERGIE[p.g === 'w' ? 'w' : 'm'] * p.kg * (1 - (p.kfa > 3 && p.kfa < 60 ? p.kfa : kfaFormel(p) ?? 25) / 100);
// Unter 18 ohne Größe oder Gewicht gilt der Richtwert der DGE für 15 bis 18 Jahre mit wenig Bewegung, nicht das Minimum für Erwachsene.
export const mindestens = p => { const t = p && umsatzTeile(p), fest = p?.alter < 18 ? p.g === 'w' ? 2000 : 2600 : p?.g === 'w' ? 1200 : 1500; return t && (t.jung || istBaby(p)) ? r10(t.umsatz * 0.9) : t && schlank(p) ? Math.max(fest, r10(bedarf(p) + t.training)) : fest; };
// So viele kcal vom Sport neben dem Krafttraining dürfen an einem Tag ungegessen bleiben, ohne dass es für den Körper knapp wird. Mit Reserven am Körper und unter 18 rechnet nur der übliche Anteil.
export const sportFrei = (p, kcal) => { const t = p && umsatzTeile(p); return !t || t.jung || istBaby(p) || !(kcal > 0) || !schlank(p) ? Infinity : Math.max(0, kcal - bedarf(p) - t.training); };
export function neuesZiel({ v, modus, kg, cm, alter, altes, person, frei = false }) {
  if (!v.kcal || !kg) return null;
  // Kein Defizit unter 18 oder wenn jemand für seine Größe schon leicht ist
  // In Schwangerschaft und Stillzeit immer der ganze Bedarf, und nie weniger, weil das Gewicht steigt
  // Der gelernte Verbrauch fällt leicht zu klein aus, weil beim Eintragen etwas fehlt. Hier korrigiert ihn monatelang kein Check-in, darum gilt mindestens die Formel.
  if (istBaby(person)) return { ...makros(r10(Math.max(v.kcal, formel(person) || 0)), cm > 0 ? Math.min(kg, 30 * (cm / 100) ** 2) : kg, 'halten', 1.2), modus: 'halten', jung: alter < 18, leicht: false };
  const jung = modus === 'abnehmen' ? !(alter >= 18) : alter > 0 && alter < 18, bmi = cm > 0 ? kg / (cm / 100) ** 2 : 0, leicht = bmi > 0 && bmi < (alter >= 65 ? 23 : 20), m = (jung || leicht) && modus === 'abnehmen' ? 'halten' : modus; const basis = (m === 'abnehmen' || m === 'reko' && alter >= 18 && !leicht) && !(alter >= 65) && v.sd > GRENZE_SD ? v.kcal * (1 - PUFFER) : v.kcal; let soll = basis * (1 + faktor(m, alter, person?.geuebt));
  // Wer beim Eintragen viel vergisst, bei dem fällt der gelernte Verbrauch zu klein aus. Darum gelten 1.200 und 1.500 kcal auch dann. Nur wer schon nach der Formel weniger verbraucht, darf darunter liegen.
  const fest = person && alter >= 18 ? Math.floor(Math.min(person.g === 'w' ? 1200 : 1500, formel(person) || 0) / 10) * 10 : 0, grund = person ? umsatzTeile(person)?.grund : null, unten = Math.max(grund ? grund * (m !== 'abnehmen' ? 1.2 : 1.2 - 0.1 * klemme((bmi - 23) * 2, 0, 1) - 0.05 * klemme((bmi - 27) * 2, 0, 1)) : 1200, m === 'abnehmen' ? Math.min(v.kcal, mindestens(person)) : 0, fest); soll = Math.max(soll, unten); // Nie nahe an den Grundumsatz
  if (m === 'abnehmen') soll = Math.max(soll, basis - MINUS_MAX); // Mehr Defizit kostet im Schnitt Muskeln (Murphy und Koehler 2022). Steht vor der Dämpfung, damit das Ziel nie um mehr als 150 kcal springt.
  const boden = m === 'abnehmen' && alter < 65 && basis * (1 + faktor(m, alter)) < unten * 0.95; // Die Untergrenze verhindert ein kleineres Ziel. Das steht dann im Check-in.
  const grenze = v.sicher === 'niedrig' ? 100 : 150;
  if (altes?.kcal && !frei) soll = Math.max(unten, klemme(altes.kcal + (soll - altes.kcal) * 0.8, altes.kcal - grenze, altes.kcal + grenze));
  // Ab 65 ohne starkes Übergewicht rät die App vom Abnehmen ab. Wer es trotzdem will, bekommt im Check-in nie noch weniger vorgeschlagen.
  const ab65 = alter >= 65 && m === 'abnehmen' && bmi > 0 && bmi < 27 && altes?.kcal > 0 && !frei; if (ab65) soll = Math.max(soll, altes.kcal);
  // Wer wächst, nimmt zu und vergisst beim Eintragen viel. Beides sieht für die App wie ein kleiner Verbrauch aus. Darum senkt der Check-in unter 18 nie, und ein neu gerechnetes Ziel liegt nie unter der Formel.
  const kind = alter > 0 && alter < 18; if (kind) soll = Math.max(soll, frei || !altes?.kcal ? person && formel(person) || 0 : Math.max(altes.kcal, person ? mindestens(person) : 0));
  soll = r10(soll); if (altes?.kcal && !frei && Math.abs(soll - altes.kcal) < 40 && altes.kcal >= fest) return { kcal: altes.kcal, e: altes.e, k: altes.k, f: altes.f, modus: m, jung, leicht, kind, ab65, boden };
  const kgE = bmi > 25 ? 25 * (cm / 100) ** 2 : kg; // Körperfett braucht kein Eiweiß: Für Eiweiß und Fett zählt nur das Gewicht bis BMI 25, sonst bleibt beim Abnehmen kaum Platz für anderes
  // Unter 18 gilt das Eiweiß aus jung.js, und was dazukommt, sind Kohlenhydrate
  if (kind) return { ...(altes?.kcal && !frei && m === modus ? { kcal: soll, e: altes.e, f: altes.f, k: r5((soll - altes.e * 4 - altes.f * 9) / 4) } : makros(soll, kgE, m, eiweiss(kg, cm) / kgE)), modus: m, jung, leicht, kind };
  const jeKg = alter >= 65 ? AB65_EIWEISS : MODI[m].eiweiss;
  return { ...(altes?.kcal && !frei && m === modus ? wieBisher(altes, soll, kgE, m, jeKg) : makros(soll, kgE, m, jeKg)), modus: m, jung, leicht, boden };
}

// Was die App in Schwangerschaft und Stillzeit anders macht
export const babyText = p => ({
  ziel: 'In dieser Zeit plant die App kein Abnehmen, keinen Aufbau und kein Körperfettziel. Auch der Wochen-Check-in macht Pause, denn dein Gewicht darf sich jetzt ändern.',
  essen: 'Ab dem 4. Monat kommen 250 kcal am Tag dazu, ab dem 7. Monat und beim vollen Stillen 500. War dein Gewicht vorher hoch, bewegst du dich weniger oder isst dein Kind schon Brei, reicht auch weniger. Eine Diät passt jetzt nicht.',
  training: `Im Training bleiben immer mindestens 3 Wiederholungen in Reserve. ${String(p?.baby) === '4' ? 'Nach der Geburt kommt erst die Rückbildung. Frag deine Hebamme, ab wann du wieder Gewichte heben kannst.' : 'Atme beim Drücken aus und halte nicht die Luft an. Lieg später in der Schwangerschaft nicht lange flach auf dem Rücken.'}`,
  arzt: 'Sprich Essen, Training und Supplemente mit deiner Ärztin oder Hebamme ab. Bei Blutungen, Schmerzen, Schwindel oder Wehen hör sofort auf und ruf dort an.',
});

/* ---------- Zielgewicht nach Körpergröße ---------- */
// Richtwert für Trainierende: oberer Teil des normalen BMI-Bereichs. Unter 18 keine Angabe.
export function zielgewicht({ cm, alter, g = 'm' }) {
  if (!(cm > 120) || alter > 0 && alter < 18) return null;
  // Ab 65 liegt der günstige Bereich höher
  const q = (cm / 100) ** 2, alt = alter >= 65, [a, b] = alt ? [24, 27] : g === 'w' ? [20.5, 22.5] : [22.5, 24]; return { von: Math.round(a * q), bis: Math.round(b * q), normVon: Math.round((alt ? 22 : 18.5) * q), normBis: Math.round((alt ? 28.9 : 24.9) * q) };
}
// Bei wie viel Prozent Körperfett die Phase wechselt, nach Alter: bis 39, bis 59, ab 60. Reihenfolge: Cut nötig ab, Aufbau bis, Aufbau lohnt ab, Cut bis.
// Der erste Wert ist die Obergrenze des gesunden Bereichs (Gallagher 2000). Zwischen Ende des Cuts und Ende des Aufbaus liegt Abstand, damit es nicht hin und her springt.
const GRENZEN = { m: [[20, 18, 14, 13], [22, 20, 17, 16], [25, 23, 20, 19]], w: [[33, 30, 25, 24], [34, 31, 27, 26], [36, 33, 29, 28]] };
export function grenzen(g, alter, leicht) { const [cutAb, aufbauBis, aufbauAb, cutBis] = (GRENZEN[g] || GRENZEN.m)[alter < 40 ? 0 : alter < 60 ? 1 : 2].map(x => x + (leicht ? 1 : 0)); return { cutAb, aufbauBis, aufbauAb, cutBis }; }
// Körperfett nach dem Spiegel: Stufen in Dreierschritten, weiter oben breiter. Gespeichert wird die Mitte.
export const KFASTUFEN = {
  m: [[6, 8, 'Feine Streifen in den Muskeln, Adern fast überall. Auf Dauer nicht gesund.'], [9, 11, 'Alle Bauchmuskeln klar zu sehen, Adern an den Armen'], [12, 14, 'Obere Bauchmuskeln zu sehen, Schultern und Arme klar getrennt'], [15, 17, 'Bauchmuskeln deuten sich bei gutem Licht an, Arme haben Konturen'], [18, 20, 'Flacher Bauch ohne sichtbare Muskeln, Arme zeigen sich beim Anspannen'], [21, 23, 'Etwas Polster an Bauch und Hüfte, Muskeln wirken weich'], [24, 27, 'Bauch wölbt sich leicht vor, kaum Konturen'], [28, 32, 'Deutlicher Bauch, auch Brust und Rücken sind weich'], [33, 40, 'Runder Bauch, das Fett verteilt sich über den ganzen Körper']],
  w: [[14, 16, 'Bauchmuskeln und Adern klar zu sehen. Auf Dauer nicht gesund, die Periode kann ausbleiben.'], [17, 19, 'Bauchmuskeln zu sehen, Arme und Beine klar geformt'], [20, 22, 'Bauchmuskeln deuten sich bei gutem Licht an, Schultern haben Konturen'], [23, 25, 'Flacher Bauch, leichte Konturen an Armen und Beinen'], [26, 28, 'Weiche Formen, etwas mehr an Hüfte und Oberschenkeln'], [29, 32, 'Runde Hüfte und Oberschenkel, kleines Polster am Bauch'], [33, 37, 'Bauch, Hüfte und Arme weich, Muskeln nicht zu sehen'], [38, 45, 'Das Fett verteilt sich über den ganzen Körper, auch an Rücken und Armen']],
};
// Normaler Bereich nach Alter: bis 39, bis 59, ab 60 (Gallagher und andere 2000)
export const kfaNormal = (g, alter) => (g === 'w' ? [[21, 33], [23, 34], [24, 36]] : [[8, 20], [11, 22], [13, 25]])[alter < 40 ? 0 : alter < 60 ? 1 : 2];
export const kfaMitte = ([a, b]) => (a + b) / 2;
export const kfaStufe = (g, v) => { const l = KFASTUFEN[g === 'w' ? 'w' : 'm'], i = l.findIndex(x => Math.round(v) <= x[1]); return i < 0 ? l.length - 1 : i; };
// Erster Vorschlag aus Größe, Gewicht, Alter und Geschlecht. Deurenberg und andere 1991, im Schnitt gut 4 Prozentpunkte daneben, bei viel Muskeln zu hoch.
export const kfaFormel = ({ g, alter, cm, kg }) => alter >= 18 && cm > 120 && kg > 25 ? klemme(1.2 * kg / (cm / 100) ** 2 + 0.23 * alter - (g === 'w' ? 0 : 10.8) - 5.4, 6, 50) : null;
// Körperfett heute: Mittel der letzten Messungen, neue zählen mehr. Hat sich das Gewicht seitdem um mehr als 1 kg geändert, wird jede mitgerechnet: Zunahme zu 60 % Fett, bei Frauen zu 70 %, Abnahme zu 80 %.
export function kfaHeute(liste, heute, kg, kgAm, g) {
  if (!liste?.length) return null; const l = [...liste].sort((a, b) => a.d < b.d ? -1 : 1), neu = l.at(-1);
  const m = l.filter(x => abstand(x.d, neu.d) <= 84).slice(-4).map(x => { const da = kgAm(x.d), diff = kg > 0 && da > 0 ? kg - da : 0, grob = Math.abs(diff) >= 1; return { g: 0.5 ** (abstand(x.d, neu.d) / 28), v: grob ? klemme((da * x.v / 100 + diff * (diff < 0 ? 0.8 : g === 'w' ? 0.7 : 0.6)) / kg * 100, 4, 60) : x.v, grob }; });
  const v = m.reduce((a, x) => a + x.v * x.g, 0) / m.reduce((a, x) => a + x.g, 0); return { v, tage: abstand(neu.d, heute), grob: m.at(-1).grob || !!neu.s, mittel: Math.abs(v - neu.v) >= 0.3 };
}
// Welche Phase passt? Körperfett entscheidet. Fehlt es, zählt das Gewicht zur Größe.
// kfa: Ergebnis von kfaHeute, wochen: wie lange die Phase schon läuft, vorher: die Phase davor, progression: Kraftentwicklung von 0 bis 100, wunsch: Wunschgewicht aus den Etappen,
// geschafft: -1 beim Abnehmen erreicht, 1 beim Zunehmen erreicht. Dann rät die App nicht mehr, darüber hinaus weiterzumachen.
// Ab 65 raten Fachleute bei leichtem Übergewicht vom Abnehmen ab, weil Muskeln und Kraft verloren gehen (ESPEN 2022, Geriatrie). Darum schlägt die App es erst ab BMI 30 vor und hört bei 27 auf.
const AB65 = 'Ab 65 kostet Abnehmen leicht Muskeln und Kraft. Ohne starkes Übergewicht ist es besser, das Gewicht zu halten und stärker zu werden.';
// Ohne Körperfett sagt der BMI bei Trainierten wenig. Darum zählt der Bauchumfang: ab der halben Körpergröße ist es zu viel Bauchfett (NICE NG246, gilt für Frauen, Männer und bei viel Muskeln).
// Fehlt auch der, gilt eine Grenze nach Alter, ab der im Schnitt zu viel Körperfett da ist (Tabelle aus PMC4672357, 2993 Erwachsene). Ab BMI 30 ist es fast immer Fett.
export const bauchZuViel = (bauch, cm) => bauch > 40 && cm > 120 ? bauch / cm >= 0.5 : null;
const bmiGrenze = (g, alter) => alter < 30 ? g === 'w' ? 27 : 28 : alter < 40 ? 27 : 25.8;
function zuViel({ bmi, g, alter, bauch, cm }) { if (bmi >= 30) return true; if (bmi < 25) return false; return bauchZuViel(bauch, cm) ?? bmi >= bmiGrenze(g, alter); }
// Unterer Teil des normalen Bereichs. Eine feste Grenze aus Studien gibt es dafür nicht, das ist ein Richtwert der App.
const eherLeicht = (kg, cm, g) => kg / (cm / 100) ** 2 < (g === 'w' ? 20 : 21);
export function empfehleModus({ modus, kg, cm, alter, g = 'm', kfa: k, bauch, wochen = 0, progression, vorher, wunsch, geschafft = 0 }) {
  if (alter > 0 && alter < 18) {
    // Größe und Gewicht bewertet die App hier nicht, die Grenzen für Erwachsene passen nicht. Nur die Zeit zählt: Ein Aufbau läuft höchstens 16 Wochen am Stück.
    if (modus === 'aufbau' && wochen >= 16) return { modus: 'reko', text: `Du isst seit ${wochen} Wochen extra viel. Mach eine Pause vom Aufbau, stärker wirst du trotzdem.` };
    return { modus: modus === 'aufbau' || modus === 'halten' ? modus : 'reko', text: 'Unter 18 plant die App kein Kaloriendefizit, denn dein Körper wächst noch.' };
  }
  const z = zielgewicht({ cm, alter, g }); if (!z || !kg || !(alter > 0)) return { modus, text: 'Trag Alter, Größe und Gewicht ein, dann schlägt die App dir ein Ziel vor.' };
  const kfa = k?.v || null, G = grenzen(g, alter, kg < z.von), q = (cm / 100) ** 2, bmi = kg / q, leicht = bmi < (alter >= 65 ? 23 : 20), alt = alter >= 65, cutGeht = bmi >= (alt ? 30 : 21), statt = alt && !leicht ? AB65 : 'Zum Abnehmen bist du zu leicht, darum erst mal Rekomposition.', mitte = Math.round((z.von + z.bis) / 2), oben = Math.floor((alter >= 65 ? 28 : 25) * q), halb = (G.aufbauAb + G.aufbauBis) / 2;
  const F = kfa ? `Dein Körperfett liegt ${k.grob ? 'geschätzt ' : k.mittel ? 'im Mittel der letzten Werte ' : ''}bei ${fmt(kfa, 1)} %. ` : '', messen = !kfa ? ' Mit deinem Körperfett entscheidet die App genauer als nur mit dem Gewicht.' : k.tage > 60 ? ' Schätz dein Körperfett mal wieder neu, der letzte Wert ist über zwei Monate alt.' : '';
  const bei = (p, w) => kfa ? `bei etwa ${p} % Körperfett` : `bei etwa ${w} kg`, erreicht = `Du hast dein Wunschgewicht von ${fmt(wunsch, 1)} kg erreicht`;
  if (kg < z.normVon + (modus === 'aufbau' ? 1 : 0)) return { modus: 'aufbau', text: 'Für deine Größe bist du sehr leicht. Zunehmen steht jetzt vorn. Hast du ungewollt abgenommen oder fällt dir das Essen schwer, geh damit bitte zum Arzt.' };
  if (modus === 'abnehmen') {
    if (leicht) return { modus: kfa && kfa <= G.aufbauAb ? 'aufbau' : 'reko', text: 'Du bist für deine Größe schon leicht. Ein Defizit kostet dich jetzt vor allem Muskeln.' };
    if (alt && bmi < 27) return { modus: 'reko', text: `${F}${AB65}` };
    if (geschafft < 0) return { modus: 'halten', text: `${F}${erreicht}, jetzt passt Halten. Willst du weiter abnehmen, trag ein neues ein.` };
    // Messwerte schwanken, darum endet eine Phase in den ersten Wochen nur bei deutlichem Abstand
    if (kfa ? kfa <= G.cutBis - (wochen < 4 ? 2 : 0) : kg <= mitte - (wochen < 4 ? 2 : 0)) return { modus: 'halten', text: wochen < 1 ? `${F}Du bist schon schlank genug, weiter abnehmen bringt dir jetzt wenig. Halten passt besser.` : `${F}Das Abnehmen ist geschafft. Jetzt zwei Wochen halten, danach kann der nächste Aufbau starten.` };
    if (wochen >= 12) return { modus: 'halten', text: `Du bist seit ${wochen} Wochen im Defizit. Mach zwei Wochen Pause zum Durchatmen, danach geht das Abnehmen weiter.` };
    // Liegt das eigene Wunschgewicht davor, endet das Abnehmen dort
    const eigen = wunsch > 0 && wunsch < kg && (kfa && !alt || wunsch > (alt ? 27 * q : mitte)), ziel = eigen ? `bei deinem Wunschgewicht von ${fmt(wunsch, 1)} kg${kfa && !alt ? ` oder bei etwa ${G.cutBis} % Körperfett` : ''}` : alt ? `bei etwa ${Math.floor(27 * q)} kg` : bei(G.cutBis, mitte); return { modus, text: `${F}Das Abnehmen läuft, Schluss ist ${ziel}.${messen}`, weiter: [alt ? 'Rekomposition' : 'Halten', ziel] };
  }
  if (modus === 'aufbau') {
    // Schluss ist bei zu viel Körperfett oder an der Grenze zum Übergewicht. Das Gewicht zählt nicht, solange es vor allem Muskeln sind.
    const p = wochen < 8 ? 2 : 0, fett = kfa && kfa >= G.aufbauBis + p, schwer = kg >= oben + p && (!kfa || kfa >= halb), eigen = wunsch > kg && wunsch < oben, ende = eigen ? `bei deinem Wunschgewicht von ${fmt(wunsch, 1)} kg${kfa ? ` oder bei etwa ${G.aufbauBis} % Körperfett` : ''}` : !kfa ? `bei etwa ${oben} kg` : kg >= oben ? `bei etwa ${Math.round(halb)} % Körperfett` : `bei etwa ${G.aufbauBis} % Körperfett oder ${oben} kg`;
    if (fett || schwer) return { modus: cutGeht ? 'abnehmen' : 'reko', text: `${F}${schwer ? `Mit ${fmt(kg, 1)} kg bist du an der Grenze zum Übergewicht. ` : ''}Weiter aufbauen bringt jetzt vor allem Fett. ${cutGeht ? 'Zeit zum Abnehmen, also für einen Cut.' : statt}${messen}` };
    if (geschafft > 0) return { modus: 'halten', text: `${F}${erreicht}, jetzt passt Halten. Willst du weiter aufbauen, trag ein neues ein.` };
    const dann = eigen ? 'Halten' : alt ? 'Rekomposition' : 'Abnehmen'; return { modus, text: `${F}Der Aufbau läuft, Schluss ist ${ende}. Dann ist ${dann} dran.${messen}`, weiter: [dann, ende] };
  }
  if (modus === 'halten' && vorher === 'abnehmen') {
    // Nach dem Cut kommt etwas Wasser zurück, darum mit Abstand zur Grenze
    const fertig = kfa ? kfa <= G.cutBis + 1.5 : kg <= mitte + 2; if (geschafft < 0 && !fertig) return { modus, text: `${F}${erreicht} und hältst es jetzt.` };
    if (wochen < 2) return { modus, text: 'Kurze Pause nach dem Defizit. Dein Körper stellt sich auf mehr Essen ein.', weiter: [fertig ? 'Aufbau' : cutGeht ? 'Abnehmen' : 'Rekomposition', 'nach zwei Wochen'] };
    return fertig ? { modus: 'aufbau', text: `${F}Du bist schlank genug für den nächsten Aufbau. Mit einem kleinen Überschuss wachsen Muskeln am besten. Bist du zufrieden, wie es ist, bleib einfach bei Halten.` } : cutGeht ? { modus: 'abnehmen', text: `${F}Die Pause ist vorbei, das Abnehmen kann weitergehen.` } : { modus: 'reko', text: `${F}Die Pause ist vorbei. ${statt}` };
  }
  if (!(geschafft < 0) && cutGeht && (kfa ? kfa >= G.cutAb : alt ? kg > z.normBis + 3 : zuViel({ bmi, g, alter, bauch, cm }))) return { modus: 'abnehmen', text: `${F}${!kfa && !alt && bauchZuViel(bauch, cm) ? 'Dein Bauchumfang liegt über der Hälfte deiner Größe. ' : ''}Etwas Fett abbauen bringt dir gerade am meisten.${alt ? ' Besprich das vorher mit deinem Arzt, denn ab 65 gehen dabei leichter Muskeln verloren.' : ''}${messen}` };
  if (modus === 'halten') return { modus, text: `${F}${kg >= z.von && kg <= z.bis ? `Dein Gewicht passt zu deiner Größe (${z.von} bis ${z.bis} kg).` : 'Du hältst dein Gewicht. Willst du mehr Muskeln, wechsle zu Aufbau.'}` };
  // Rekomposition läuft, solange sie wirkt. Schlank genug, zu leicht oder Stillstand bei der Kraft beendet sie.
  const steht = wochen >= 8 && progression != null && progression < 60, platz = kfa ? kfa < (kg < z.von ? G.aufbauBis - 1 : halb) : kg < z.bis;
  if (kfa && kfa <= G.aufbauAb && (wochen >= 4 || !vorher)) return { modus: 'aufbau', text: `${F}Du bist schlank genug für einen Aufbau mit einem kleinen Überschuss.` };
  if (steht && platz) return { modus: 'aufbau', text: `${F}Deine Kraft steigt nach ${wochen} Wochen kaum noch. Mit etwas mehr Kalorien geht es weiter.` };
  if (steht && cutGeht) return { modus: 'abnehmen', text: `${F}Deine Kraft steigt nach ${wochen} Wochen kaum noch. Kurz abnehmen schafft Platz für den nächsten Aufbau.` };
  if (wochen >= (eherLeicht(kg, cm, g) ? 4 : 12) && kg < z.von && (!kfa || kfa < halb)) return { modus: 'aufbau', text: `${F}Nach ${wochen} Wochen Rekomposition bist du für deine Größe noch leicht. Zum Zunehmen brauchst du einen kleinen Überschuss.` };
  const zeit = kg < z.von && (!kfa || kfa < halb), wann = [kfa && `bei etwa ${G.aufbauAb} % Körperfett`, zeit && `nach ${eherLeicht(kg, cm, g) ? 'vier' : 'zwölf'} Wochen`, 'wenn deine Kraft stehen bleibt'].filter(Boolean);
  return { modus: 'reko', text: `${F}Rekomposition passt, solange deine Kraft steigt.${messen}`, weiter: !platz && !cutGeht ? null : [platz ? 'Aufbau' : 'Abnehmen oder Aufbau', wann.length > 1 ? `${wann.slice(0, -1).join(', ')} oder ${wann.at(-1)}` : wann[0]] };
}

// Kurze Sätze unter dem Ziel, nur was für diese Person zählt. z: das gerechnete Ziel
export function achtung(p, z) {
  if (!z || p.alter < 18 || istBaby(p)) return []; const l = [], cut = z.modus === 'abnehmen';
  if (cut && p.alter >= 65) l.push(p.kg / (p.cm / 100) ** 2 < 30 ? `${AB65} Willst du trotzdem abnehmen, sprich vorher mit deinem Arzt.` : 'Ab 65 gehen beim Abnehmen leichter Muskeln verloren. Sprich vorher mit deinem Arzt und bleib beim Krafttraining.');
  else if (cut) l.push(p.g === 'w' && p.alter < 55 ? 'Bleibt deine Periode aus oder kommt sie unregelmäßig, isst du vielleicht zu wenig. Iss dann wieder mehr und geh zu deiner Frauenärztin.' : 'Bist du dauernd müde, oft krank oder wirst schwächer, isst du vielleicht zu wenig. Iss dann wieder mehr.');
  l.push('Hast du kranke Nieren, klär die Eiweißmenge vorher mit deinem Arzt.'); return l;
}

// Steht unter „Datenquellen“ in den Einstellungen
export const QUELLEN = [
  ['Welches Ziel passt', 'Ist dein Körperfett bekannt, entscheidet es. Sonst zählt der Bauchumfang: Er soll unter der Hälfte der Körpergröße bleiben, bei Frauen, Männern und auch mit viel Muskeln (NICE-Leitlinie NG246). Der BMI allein ist gerade bei Männern und im mittleren Bereich ungenau (Romero-Corral und andere 2008, International Journal of Obesity). Fehlt der Bauchumfang, nimmt die App unter 40 höhere BMI-Grenzen von 27 oder 28 (Auswertung mit 2993 Erwachsenen, PMC4672357). Ab wann jemand leicht genug für einen Aufbau ist und nach wie vielen Wochen gewechselt wird, legt keine Studie fest. Auch die zwei Wochen Halten nach zwölf Wochen Abnehmen sind eine Praxisregel. Mit Pausen gingen in einer Studie mit Trainierten weder mehr Fett noch weniger Muskeln verloren als ohne (Peos und andere 2021, ICECAP). Das sind Richtwerte der App.'],
  ['Überschuss und Defizit', 'Beim Aufbau isst du 8 % über deinem Verbrauch, wer noch nicht lange trainiert 10 %. Ein kleiner Überschuss reicht: Wer schneller zunahm, setzte vor allem mehr Fett an, nicht mehr Muskeln (Helms und andere 2023, Sports Medicine Open, nur 17 Personen). Empfohlen sind 0,25 bis 0,5 % vom Körpergewicht pro Woche, mit viel Erfahrung eher weniger (Iraki und andere 2019, Sports). Wie groß der Überschuss genau sein muss, ist nicht bekannt (Slater und andere 2019, Frontiers in Nutrition). Beim Abnehmen isst du 20 % unter deinem Verbrauch, höchstens 500 kcal am Tag, darüber gehen im Schnitt Muskeln verloren (Murphy und Koehler 2022). Solange dein Verbrauch nur geschätzt ist, zieht die App beim Abnehmen und bei Rekomposition noch einmal 5 % ab, weil beim Eintragen fast immer etwas vergessen wird. Das ist eine eigene Regel, keine aus Studien. Empfohlen sind 0,5 bis 1 % vom Körpergewicht pro Woche (Helms und andere 2014, Journal of the International Society of Sports Nutrition). Rekomposition klappt auch bei Trainierten (Barakat und andere 2020, Strength and Conditioning Journal). Mit viel Eiweiß ging es in einer neueren Studie über zehn Wochen sowohl beim Halten der Kalorien als auch mit einem mäßigen Defizit (European Journal of Applied Physiology 2026).'],
  ['Kalorien zum Start', 'Grundumsatz nach Mifflin-St Jeor. Bei Sportlern schätzt diese Formel oft falsch, die von ten Haaf und Weijs (2014, PLoS One) passt dort besser (O’Neill und andere 2023, Sports Medicine). Für Geübte zwischen 18 und 40 mit mindestens drei Trainings nimmt die App die Mitte aus beiden. Das ist eine eigene Lösung, weil die Sportler in der Studie mehr trainiert haben als die meisten. Danach zählt dein echter Verlauf.'],
  ['Wiederholungen und leichte Wochen', 'Muskeln wachsen mit bis zu 8, 9 bis 15 oder mehr als 15 Wiederholungen ähnlich, für die Kraft sind schwerere Gewichte besser (Lopez und andere 2021, 28 Studien). Dass eine leichte Woche mehr Muskeln bringt, ist nicht belegt. In einer Studie mit einer ganzen Woche Pause wuchsen die Muskeln gleich gut, die Kraft stieg etwas weniger (Coleman und andere 2024, PeerJ). Der Deload hier ist darum keine Pause, sondern leichteres Training zum Erholen. Der Ablauf mit sechs Wochen ist eine bewährte Einteilung, aber keine feste Regel aus Studien.'],
  ['Unter 18', 'Kein Defizit und keine Bewertung von Größe und Gewicht. Fachleute raten Jugendlichen von Diäten ab, weil sie das Risiko für Essstörungen erhöhen (American Academy of Pediatrics 2016). Wer Sorgen wegen des Gewichts hat, geht am besten in die Arztpraxis.'],
  ['Eiweiß', '1,8 bis 2,2 g je Kilogramm Körpergewicht, bei höherem Gewicht nur bis BMI 25 gerechnet. Mehr als etwa 1,6 g brachten in einer Übersicht mit 49 Studien im Schnitt keine weiteren Muskeln (Morton und andere 2018, British Journal of Sports Medicine). Beim Abnehmen plant die App etwas Vorrat ein. Ab 65 sind es 1,5 g: Dort raten Fachleute zu 1,0 bis 1,2 g, mit Training zu 1,2 g oder mehr (PROT-AGE-Gruppe 2013, Journal of the American Medical Directors Association).'],
  ['Genug Energie', 'Nach dem Sport sollen je Kilogramm fettfreie Masse mindestens 30 kcal (Frauen) oder 25 kcal (Männer) für den Körper übrig bleiben, solange du keine größeren Reserven hast. Das sind Richtwerte aus dem IOC-Konsens 2023 (British Journal of Sports Medicine), eine feste Grenze gibt es nicht. Für Männer liegt sie wohl niedriger, darum nimmt die App das obere Ende der Spanne.'],
  ['Frauen und Männer', 'Mit demselben Training bauen Frauen im Verhältnis genauso gut Muskeln auf wie Männer (Refalo und andere 2025, PeerJ). Darum gelten für alle dieselben Sätze, Pausen und Reserven. Training nach dem Zyklus ist nicht belegt (Colenso-Semple und andere 2023, Frontiers in Sports and Active Living). Wichtiger ist, wie du dich an dem Tag fühlst, und danach fragt die App vor dem Training.'],
  ['Ab 60 und ab 65', 'Ab 65 schlägt die App Abnehmen erst bei starkem Übergewicht vor, weil sonst Muskeln und Kraft verloren gehen (ESPEN-Leitlinie Geriatrie 2022, Clinical Nutrition). Ab 60 und im ersten halben Jahr bleibt in der Peak Week eine Wiederholung in Reserve. Das ist eine Vorsichtsregel: Bis gar nichts mehr geht, muss für Muskeln und Kraft niemand trainieren (American College of Sports Medicine 2026).'],
  ['Schwangerschaft und Stillzeit', 'Zuschläge von 250 und 500 kcal nach der Deutschen Gesellschaft für Ernährung (2015), keine Diät beim Stillen nach dem Netzwerk Gesund ins Leben (2016), Krafttraining mit mittlerer Anstrengung nach Duchette und anderen 2024 (International Journal of Women’s Health). Die 3 Wiederholungen in Reserve sind eine Vorsichtsregel.'],
];

/* ---------- Wöchentlicher Check-in ---------- */
export function checkinFaellig(e, heute, erster) { // e: { letzter, tag }
  const l = [e?.letzter, erster].filter(Boolean), ab = l.filter(d => d <= heute).sort().at(-1); return ab ? abstand(ab, heute) >= 7 : l.length > 0; // Tage nach heute stammen von einer falsch gestellten Uhr. // erster: Tag des letzten neuen Ziels. Auch danach vergeht erst eine Woche.
}
export function checkinText(v, modus, altes, neu) {
  const l = [];
  if (v.einnahme) l.push(`Du hast im Schnitt ${fmt(v.gegessen ?? v.einnahme)} kcal gegessen, gerechnet aus ${v.tage === 1 ? 'einem Tag' : `${v.tage} Tagen`}.`);
  if (v.kgWoche != null) l.push(Math.abs(v.kgWoche) < 0.05 ? 'Dein Gewicht ist stabil.' : `Dein Gewicht ${v.kgWoche > 0 ? 'steigt' : 'sinkt'} um ${fmt(Math.abs(v.kgWoche), 1)} kg pro Woche.`);
  else l.push(neu?.kind ? 'Für den Gewichtstrend braucht die App noch Einträge. Einmal pro Woche wiegen reicht.' : v.woche >= 3 ? 'Für den Gewichtstrend braucht die App noch ein paar Tage. Nach einem neuen Ziel, einer Pause oder dem Start mit Kreatin ändert sich zuerst das Wasser im Körper.' : 'Für den Gewichtstrend fehlen noch Einträge. Wieg dich mindestens dreimal pro Woche.');
  if (v.kcal) l.push(`Dein Verbrauch liegt bei etwa ${fmt(r10(v.kcal))} kcal${v.sicher === 'gut' ? '' : v.sicher === 'mittel' ? ', noch etwas unsicher' : ', das ist noch grob geschätzt'}.`);
  if (neu && altes) { const d = neu.kcal - altes.kcal; l.push(d ? `Darum ${d > 0 ? 'mehr' : 'weniger'}: ${fmt(Math.abs(d))} kcal ${d > 0 ? 'rauf' : 'runter'} für ${MODI[modus].name}.` : `Dein Ziel passt weiter zu ${MODI[modus].name}.`); }
  if (neu?.kind && altes && v.kcal && v.kcal * (1 + MODI[modus].faktor) < neu.kcal * 0.95) l.push('Weniger schlägt die App unter 18 nicht vor, denn dein Körper wächst noch.');
  if (neu?.ab65 && altes && v.kcal && v.kcal * (1 + faktor(modus, 65)) < neu.kcal * 0.95) l.push('Weniger schlägt die App ab 65 nicht vor, solange du kein starkes Übergewicht hast.');
  if (neu?.boden && altes && v.kgWoche > -0.2) l.push('Weniger schlägt die App nicht vor, sonst fehlt deinem Körper Energie. Nimmst du trotzdem nicht ab, fehlt beim Eintragen wahrscheinlich etwas.');
  return l;
}
// Ganz am Anfang gibt es noch keine laufende Phase. Wer für seine Größe eher leicht ist, baut dann besser gleich auf, statt mit Rekomposition zu warten.
export function startModus(d) {
  const e = empfehleModus({ ...d, modus: 'reko', vorher: null, wochen: 0 }), z = zielgewicht(d); if (e.modus !== 'reko' || !z || !(d.alter >= 18 && d.alter < 65)) return e;
  const bmi = d.kg / (d.cm / 100) ** 2, g = d.g || 'm';
  if (eherLeicht(d.kg, d.cm, g) && !(d.kfa?.v >= grenzen(g, d.alter, true).aufbauBis)) return { modus: 'aufbau', text: 'Du bist für deine Größe eher leicht. Zunehmen geht nur, wenn du etwas mehr isst, darum passt ein Aufbau. Bist du mit deinem Gewicht zufrieden, geht auch Rekomposition.' };
  if (!d.kfa?.v && bmi >= 25) return { ...e, frageBauch: !(d.bauch > 40), text: d.bauch > 40 ? 'Du wiegst mehr als üblich, aber dein Bauch liegt unter der Hälfte deiner Größe. Das spricht eher für Muskeln als für zu viel Fett, darum passt Rekomposition.' : `Du liegst im Grenzbereich. Ob Abnehmen besser passt, zeigt dein Bauchumfang: Ab ${fmt(d.cm / 2, 0)} cm empfiehlt die App Abnehmen.` };
  return { ...e, text: `${d.kfa?.v ? '' : 'Dein Gewicht passt zu deiner Größe. '}Mit Rekomposition baust du Muskeln auf und Fett ab, ohne viel zu- oder abzunehmen.` };
}
