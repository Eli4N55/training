// Urlaub, Krankheit und Pause: Welche Tage sind frei, und wie geht es danach weiter? Reine Logik ohne Oberfläche.
// Ein Eintrag: { id, art, von, bis (null, solange offen), schwer: Fieber und Ähnliches, sofort: ohne Wiedereinstieg, am: Tag des Eintragens }
import { plus, montag, wtag, abstand, iso, vonIso, langDatum } from './logik.js';

export const ARTEN = {
  urlaub: { name: 'Urlaub', gruss: 'Schönen Urlaub', sym: 'sonne', war: 'im Urlaub', als: 'Urlaub' },
  krank: { name: 'Krank', gruss: 'Gute Besserung', sym: 'fieber', war: 'krank', als: 'Krankheit' },
  pause: { name: 'Pause', gruss: 'Genieß die Pause', sym: 'pause', war: 'in Pause', als: 'Pause' },
};
// Wiedereinstieg: bisTage zählt die Tage ohne Training. saetze und last sind Anteile vom üblichen Training, rir ist die Reserve, die mindestens bleibt.
// Gelesen sind Leitlinien und Studien, die genauen Zahlen für Sätze, Gewicht und Reserve sind daraus abgeleitete Annahmen.
export const REGELN = {
  krank: {
    leicht: { symptomfrei: 2, wochen: 1, rir: 3, saetze: 0.7, last: 0.95, danach: 'weiter', text: 'Warte 2 Tage ganz ohne Beschwerden. Dann eine etwas leichtere Woche, danach geht dein Zyklus normal weiter.', check: 'Bei einer Erkältung dauert die Sportpause insgesamt meist 7 bis 14 Tage.' },
    schwer: { symptomfrei: 7, wochen: 1, rir: 4, saetze: 0.5, last: 0.8, danach: 'neu', text: 'Kein Sport, bis du 7 Tage ganz ohne Beschwerden bist. Dann eine sehr leichte Woche, danach startet dein Zyklus neu.', check: 'Echte Grippe: mindestens 14 Tage Pause. Nach Fieber oder Husten in der Brust erst kurz zum Arzt, dann wieder schwer trainieren.' },
  },
  pause: [
    { bisTage: 6, wochen: 0, rir: null, saetze: 1, last: 1, danach: 'weiter', text: 'Ein paar Tage Pause kosten dich keine Muskeln. Mach einfach da weiter, wo du warst.' },
    { bisTage: 13, wochen: 1, rir: 2, saetze: 1, last: 1, danach: 'weiter', text: 'Deine Kraft ist fast ganz da. Trainiere normal, aber lass diese Woche mindestens 2 Wiederholungen in Reserve.' },
    { bisTage: 27, wochen: 1, rir: 3, saetze: 0.6, last: 0.9, danach: 'neu', text: 'Mach eine Woche mit weniger Sätzen und etwas weniger Gewicht. Danach startet dein Zyklus neu.' },
    { bisTage: 55, wochen: 2, rir: 4, saetze: 0.5, last: 0.85, danach: 'neu', woche2: { rir: 3, saetze: 0.7, last: 0.9 }, text: 'Starte zwei Wochen sanft. Etwas Kraft kann weg sein, sie kommt aber schnell zurück. Danach beginnt dein Zyklus neu.' },
    { bisTage: null, wochen: 2, rir: 4, saetze: 0.5, last: 0.8, danach: 'neu', woche2: { rir: 3, saetze: 0.7, last: 0.85 }, text: 'Lass dir zwei leichte Wochen Zeit. Was du verloren hast, kommt in den ersten Wochen schnell zurück.' },
  ],
  essen: { leicht: 'Bei einem Schnupfen kannst du normal weiter essen wie geplant.', schwer: 'Solange du richtig krank bist, macht die App kein Defizit. Iss nach Appetit und trink genug.' },
  arzt: [
    'Schmerz, Druck oder Enge in der Brust',
    'Herzstolpern oder Herzrasen',
    'Atemnot in Ruhe oder schon bei leichter Belastung',
    'Ohnmacht oder starker Schwindel, vor allem beim Sport',
    'Fieber über mehr als 3 Tage oder Fieber, das wiederkommt',
    'Beschwerden über mehr als 10 Tage oder es wird wieder schlimmer',
    'Nach dem Infekt bleibst du müde oder schaffst viel weniger als sonst',
    'Dunkelbrauner oder roter Urin nach dem Training',
  ],
  notfall: 'Bei starken Brustschmerzen, Atemnot in Ruhe oder Ohnmacht sofort 112 anrufen.',
  quellen: [
    { titel: 'Deutsche Herzstiftung 2023: Sport nach einem Infekt', url: 'https://idw-online.de/de/news810199' },
    { titel: 'IOC-Konsens 2022: Akute Atemwegsinfekte im Sport (Schwellnus und andere, BJSM)', url: 'https://www.casem-acmse.org/wp-content/uploads/2024/11/1066.full_.pdf' },
    { titel: 'Expertenkonsens 2022: Sport nach COVID-19 (Deutsche Zeitschrift für Sportmedizin)', url: 'https://www.germanjournalsportsmedicine.com/fileadmin/content/archiv2022/Issue_4/DtschZSportmed_EA_Schellenberg_Recommendations_Return-to-Sport_after_COVID-19_2022-04.pdf' },
    { titel: 'CSCCa und NSCA 2019: Sicher zurück ins Training nach einer Pause', url: 'https://nsca.com/about-us/position-statements/safe-return-to-training' },
    { titel: 'Coleman und andere 2024: Eine Woche Pause mitten im Training (PeerJ)', url: 'https://peerj.com/articles/16777' },
    { titel: 'Halonen und andere 2024: Zehn Wochen Pause vom Krafttraining', url: 'https://jyx.jyu.fi/jyx/Record/jyx_123456789_97584' },
    { titel: 'Übersicht 2022: Kraft und Muskeln nach dem Ende des Trainings (Muscles)', url: 'https://www.mdpi.com/2813-0413/1/1/1' },
  ],
};

/* ---------- Einträge ---------- */
const echt = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && d >= '2000-01-01' && d < '2100-01-01' && iso(vonIso(d)) === d;
const nachVon = (a, b) => a.von < b.von ? -1 : a.von > b.von ? 1 : 0, MAX = 730;
// Stimmen die Tage? Gibt einen Satz für die Meldung zurück oder ''
export function fehler({ art, von, bis, schwer }, heute = iso()) {
  if (!Object.hasOwn(ARTEN, art || '')) return 'Tippe an, was es ist.'; if (art === 'krank' && schwer == null) return 'Tippe noch an, was du hast.';
  if (!echt(von)) return 'Wähl den ersten Tag.'; if (abstand(heute, von) > 366) return 'So weit im Voraus geht es noch nicht.'; if (bis == null) return '';
  return !echt(bis) ? 'Wähl den letzten Tag oder lass ihn leer.' : bis < von ? 'Der letzte Tag liegt vor dem ersten.' : abstand(von, bis) > MAX ? 'Der Zeitraum ist zu lang.' : '';
}
// Lässt nur gültige Einträge durch, auch aus einer kaputten Sicherung
export function pruefe(l) {
  const r = [], ids = new Set();
  for (const x of Array.isArray(l) ? l : []) {
    if (!x || typeof x !== 'object' || typeof x.art !== 'string' || !Object.hasOwn(ARTEN, x.art) || !echt(x.von)) continue;
    const bis = x.bis ?? null; if (bis !== null && (!echt(bis) || bis < x.von || abstand(x.von, bis) > MAX)) continue;
    let id = typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : `p-${x.von}`; while (ids.has(id)) id += 'x'; ids.add(id);
    r.push({ id, art: x.art, von: x.von, bis, ...(x.art === 'krank' && x.schwer === true ? { schwer: true } : {}), ...(x.sofort === true ? { sofort: true } : {}), ...(echt(x.am) ? { am: x.am } : {}) });
  }
  return ordne(r).slice(-300);
}
// Gleiche Art, die sich berührt oder überschneidet, wird ein Eintrag. Eine offene Pause reicht nur bis heute und schluckt keinen geplanten Urlaub.
export function ordne(l, heute = iso()) {
  const r = [];
  for (const x of [...l].sort(nachVon)) {
    const a = r.find(y => y.art === x.art && x.von <= plus(ende(y, heute), 1)); if (!a) { r.push({ ...x }); continue; }
    a.bis = a.bis == null || x.bis == null ? null : a.bis > x.bis ? a.bis : x.bis; if (x.schwer) a.schwer = true; if (!x.am || !a.am) delete a.am; else if (x.am < a.am) a.am = x.am;
  }
  return r;
}
// Wer für eine offene Zeit jetzt ein Ende einträgt, beendet sie damit
export const speichere = (l, x, heute = iso()) => ordne([...l.filter(y => y.id !== x.id).map(y => y.bis == null && y.art === x.art && x.bis >= heute && y.von <= x.von && x.von <= plus(heute, 1) ? { ...y, bis: x.bis } : y), x], heute);

/* ---------- Tage ---------- */
// Eine offene Pause gilt bis heute, eine geplante ohne Ende erst einmal für ihren ersten Tag
const ende = (p, heute) => p.bis ?? (p.von > heute ? p.von : heute), RANG = { pause: 0, urlaub: 1, krank: 2 };
// Was gilt an dem Tag? Krank geht vor Urlaub, Urlaub vor Pause
export function am(l, d, heute = iso()) { let r = null; for (const p of l || []) if (p.von <= d && d <= ende(p, heute) && (!r || RANG[p.art] > RANG[r.art])) r = p; return r; }
export const krank = (l, d, heute) => am(l, d, heute)?.art === 'krank';
// Freie Tage von a bis b, beide mitgezählt
export function freieTage(l, a, b, heute = iso()) { let n = 0; for (let d = a, i = 0; d <= b && i < 800; d = plus(d, 1), i++) if (am(l, d, heute)) n++; return n; }
// „Ich bin wieder da“ beendet, was gerade angezeigt wird. Gesund werden beendet nicht den Urlaub.
export function zurueck(l, heute = iso()) {
  const p = am(l, heute, heute), g = plus(heute, -1); if (!p) return l;
  return l.flatMap(x => !(x.von <= heute && heute <= ende(x, heute)) || p.art === 'krank' && x.art !== 'krank' ? [x] : x.von > g ? [] : [{ ...x, bis: g }]);
}

/* ---------- Zusammenhängende Zeit und was danach kommt ---------- */
const strenger = (a, b) => !a || !b ? a || b : { wochen: Math.max(a.wochen, b.wochen), rir: Math.max(a.rir ?? 0, b.rir ?? 0) || null, saetze: Math.min(a.saetze, b.saetze), last: Math.min(a.last, b.last), danach: a.danach === 'neu' || b.danach === 'neu' ? 'neu' : 'weiter', woche2: a.woche2 || b.woche2 };
export const regelFuer = (tage, k) => strenger(REGELN.pause.find(r => r.bisTage == null || tage <= r.bisTage), k && REGELN.krank[k]);
// trainiert: Tage mit fertigem Training, n: geplante Trainings pro Woche. tage: Tage ohne Training vom letzten bis zur Rückkehr
export function bloecke(l, { trainiert = [], n = 0, heute = iso() } = {}) {
  const r = [], t = [...trainiert].sort();
  for (const p of [...(l || [])].sort(nachVon)) {
    const bis = ende(p, heute), a = r.at(-1);
    if (a && p.von <= plus(a.bis, 1)) { if (bis > a.bis) a.bis = bis; a.teile.push(p); a.offen ||= p.bis == null; } else r.push({ von: p.von, bis, offen: p.bis == null, teile: [p] });
  }
  r.forEach((x, i) => {
    // Kurz nach der letzten Pause und noch nicht wieder trainiert: Beide zählen zusammen. Wer schon vier Wochen davor nichts eingetragen hat, bei dem zählt nur die Pause.
    const v = r[i - 1], letzte = t.findLast(d => d <= x.bis), seit = letzte ? abstand(letzte, x.von) - 1 : 99, vor = v && abstand(v.bis, x.von) <= 8 && !(letzte > v.bis) ? v : null;
    x.tage = letzte >= x.von ? abstand(letzte, x.bis) : abstand(x.von, x.bis) + 1 + (vor ? vor.tage + abstand(vor.bis, x.von) - 1 : seit <= 28 ? seit : 0);
    // Krank zählt, wenn es höchstens eine Woche vor der Rückkehr vorbei war
    const k = x.teile.filter(p => p.art === 'krank' && abstand(ende(p, heute), x.bis) < 7); x.krank = k.length ? k.some(p => p.schwer) ? 'schwer' : 'leicht' : vor?.krank && abstand(vor.bis, x.bis) < 7 ? vor.krank : '';
    x.regel = regelFuer(x.tage, x.krank); x.ab = plus(x.bis, 1); x.einBis = null;
    // Der Wiedereinstieg läuft in ganzen Wochen. Wer ab Donnerstag zurück ist, hängt den Rest der Woche vorn dran.
    if (x.regel.wochen && !x.teile.some(p => p.sofort)) x.einBis = plus(wtag(x.ab) <= 2 ? montag(x.ab) : plus(montag(x.ab), 7), 7 * x.regel.wochen - 1);
    // Erst eingetragen, als alles schon vorbei war: Der Zyklus bleibt, wie er trainiert wurde
    x.spaet = x.teile.every(p => p.am > (x.einBis || plus(montag(x.ab), 6)));
    // Wochen, in denen trotz Pause mindestens drei Viertel trainiert wurden, zählen im Zyklus
    x.trotz = []; if (n) for (let m = montag(x.von); m <= x.bis; m = plus(m, 7)) if (!(x.einBis && m > plus(x.einBis, -7 * x.regel.wochen)) && new Set(t.filter(d => d >= m && d <= plus(m, 6))).size >= n * 0.75) x.trotz.push(m);
  });
  return r;
}
// Wer nach der Pause selbst eine Woche gewählt hat (seit), bestimmt ab da selbst
const wirkt = (P, seit) => P.filter(x => !x.spaet && !(seit && x.bis < seit));
// Steckt der Tag in einer Pause oder im Wiedereinstieg?
export function lage(P, d, seit) {
  const p = (P || []).find(x => d >= x.von && d <= x.bis); if (p) return { art: 'pause', b: p };
  const e = wirkt(P || [], seit).findLast(x => x.einBis && d > x.bis && d <= x.einBis); return e ? { art: 'einstieg', b: e, regel: e.regel.woche2 && d > plus(e.einBis, -7) ? { ...e.regel, ...e.regel.woche2 } : e.regel } : null;
}
const mod = (a, n) => (a % n + n) % n;
// Stelle im Zyklus für die Woche ab mo, 0 ist die erste normale Woche. Freie Wochen und der Wiedereinstieg schieben den Zyklus nach hinten.
export function stelle({ start, seit, auf }, P, mo) {
  const len = Math.max(1, auf) + 2, anker = montag(seit && seit > start ? seit : start), W = P?.length ? wirkt(P, seit || start) : []; if (!W.length || mo <= anker) return mod(Math.round(abstand(start, mo) / 7), len);
  let m = anker, i = mod(Math.round(abstand(start, anker) / 7), len);
  for (const x of W) {
    const a = montag(x.von), z = x.einBis || x.bis; if (a > m) { const zu = a < mo ? a : mo; i = mod(i + Math.round(abstand(m, zu) / 7), len); m = zu; }
    for (; m < mo && m <= z; m = plus(m, 7)) {
      // Kurze Pausen halten den Zyklus erst an, wenn sie mindestens vier Tage der Woche treffen
      const so = plus(m, 6), y = W.find(b => { const e = b.einBis || b.bis; return b.von <= so && e >= m && (b.einBis || abstand(b.von > m ? b.von : m, e < so ? e : so) >= 3) && !b.trotz.includes(m); });
      if (!y) i = (i + 1) % len;
      // Nach langer Pause geht es neu mit Woche 1 los, nach einem unterbrochenen Deload auch. Nach Krankheit nie direkt in die Peak Week.
      else if (y.einBis && y.regel.danach === 'neu' || i === len - 1) i = 0; else if (y.krank && i === len - 2) i = Math.max(0, len - 3);
    }
  }
  return mod(i + Math.round(abstand(m, mo) / 7), len);
}

/* ---------- Essen ---------- */
// Zeiten, aus denen die App keinen Verbrauch lernt: Krankheit immer, sonst nur, wenn an mehr als einem Drittel der Tage nichts eingetragen ist
export function ohneLernen(l, hat, heute = iso()) {
  return (l || []).filter(p => p.von <= heute).map(p => ({ von: p.von, bis: ende(p, heute) < heute ? ende(p, heute) : heute, krank: p.art === 'krank' })).filter(p => {
    if (p.krank) return true; let leer = 0, n = 0; for (let d = p.von; d <= p.bis && n < 800; d = plus(d, 1)) { n++; if (d < heute && !hat(d)) leer++; } return leer >= 2 && leer * 3 > n;
  });
}
// Krank oder erst seit Kurzem wieder gesund: Ab wann gibt es wieder einen Check-in? null heißt sofort, '' heißt noch offen
export function checkAb(l, heute = iso()) {
  const k = (l || []).filter(p => p.art === 'krank' && p.von <= heute).sort((a, b) => ende(a, heute) < ende(b, heute) ? -1 : 1).at(-1); if (!k) return null; if (k.bis == null) return '';
  const ab = plus(k.bis, 8); return ab > heute ? ab : null;
}

/* ---------- Texte ---------- */
const tage = n => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`, jahr = (d, h) => d.slice(0, 4) === h.slice(0, 4) ? '' : ` ${d.slice(0, 4)}`;
const kurz = (d, h) => `${Number(d.slice(8))}.${Number(d.slice(5, 7))}.${jahr(d, h).trim()}`;
export const zeitraum = (p, h = iso()) => p.bis === p.von ? `am ${kurz(p.von, h)}` : p.bis ? `${kurz(p.von, h)} bis ${kurz(p.bis, h)}` : p.von > h ? `ab ${kurz(p.von, h)}, Ende offen` : `seit ${kurz(p.von, h)}, Ende offen`;
// Seit wann, bis wann, für die Tafel auf der Startseite
export function dauerText(p, h = iso()) {
  const seit = p.von === h ? 'Seit heute' : p.von === plus(h, -1) ? 'Seit gestern' : `Seit ${langDatum(p.von)}${jahr(p.von, h)}`; if (!p.bis) return `${seit}, das Ende ist offen.`;
  const n = abstand(h, p.bis); return `${seit} bis ${n === 0 ? 'heute' : n === 1 ? 'morgen' : `${langDatum(p.bis)}${jahr(p.bis, h)}`}.`;
}
// Ein Satz, warum es gerade leichter ist
export function warum(b) {
  const zwei = b.regel.wochen > 1, wann = zwei ? 'die ersten zwei Wochen' : 'die erste Woche'; if (b.krank) return `Du warst krank, darum fängst du ${wann} leichter an.`;
  return b.tage <= 13 ? `Nach ${tage(b.tage)} ohne Training ist deine Kraft fast ganz da, darum reicht ${wann} etwas mehr Reserve.` : `Nach ${tage(b.tage)} ohne Training muss sich dein Körper erst wieder gewöhnen, darum ${zwei ? 'sind' : 'ist'} ${wann} leichter.`;
}
export const wieLeicht = (r, rir = r.rir) => { const l = [r.saetze < 1 && 'weniger Sätze', r.last < 1 && `etwa ${Math.round((1 - r.last) * 20) * 5} % weniger Gewicht`].filter(Boolean).join(', '), t = `${l || 'Sätze und Gewicht wie immer'}, ${rir} in Reserve.`; return t[0].toUpperCase() + t.slice(1); };
// Eine Zeile für den Coach, wenn in den letzten sechs Wochen etwas war
export function coachZeile(l, h = iso()) {
  const ab = plus(h, -42), x = (l || []).filter(p => p.von <= h && ende(p, h) >= ab).map(p => `${p.art === 'krank' ? p.schwer ? 'krank mit Fieber oder starken Beschwerden' : 'leicht erkältet' : p.art === 'urlaub' ? 'Urlaub' : 'Trainingspause'} ${p.bis ? `vom ${p.von} bis ${p.bis}` : `seit ${p.von}`}`); return x.join(', ');
}
