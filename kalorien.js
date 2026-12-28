// Mitlernende Kalorien: Verbrauch aus Essen und Gewichtstrend schätzen, Ziel wöchentlich anpassen.
import { plus, abstand, fmt, umsatzTeile } from './logik.js';

export const MODI = {
  reko: { name: 'Rekomposition', kurz: 'Gewicht halten, Muskeln aufbauen, Fett langsam senken', faktor: 0, eiweiss: 2.0 },
  aufbau: { name: 'Aufbau', kurz: 'Langsam zunehmen, etwa 1 kg im Monat', faktor: 0.08, eiweiss: 1.8 },
  halten: { name: 'Halten', kurz: 'Gewicht und Form bleiben, wie sie sind', faktor: 0, eiweiss: 1.8 },
  abnehmen: { name: 'Abnehmen', kurz: 'Cut: Fett verlieren und Muskeln behalten', faktor: -0.15, eiweiss: 2.2 },
};
const mittel = l => l.reduce((a, b) => a + b, 0) / l.length, r10 = x => Math.round(x / 10) * 10, r5 = x => Math.round(x / 5) * 5, klemme = (x, a, b) => Math.min(b, Math.max(a, x));
const KCAL_KG = 7700;

// Startwert, solange noch Daten fehlen: Formel aus Größe, Gewicht, Alter, Schritten und Trainings
export const formel = p => p && umsatzTeile(p)?.umsatz || null;

/* ---------- Verbrauch ---------- */
// tage: [{ d, kcal }], gewichte: [{ d, kg }], wechsel: Tage, an denen die Phase gewechselt hat. Mischt Startwert und Messung nach ihrer Unsicherheit.
export function verbrauch({ tage, gewichte, start, startSd = 250, heute, fenster = 35, wechsel = [] }) {
  const ab = plus(heute, -fenster), t = tage.filter(x => x.d >= ab && x.d < heute && x.kcal > 0), med = t.length ? [...t].sort((a, b) => a.kcal - b.kcal)[Math.floor(t.length / 2)].kcal : 0;
  const voll = t.filter(x => x.kcal >= Math.max(800, med * 0.5)), g = gewichte.filter(x => x.d >= plus(ab, -3) && x.d <= heute).sort((a, b) => a.d < b.d ? -1 : 1);
  const aus = { kcal: start || null, sd: startSd, einnahme: voll.length ? mittel(voll.map(x => x.kcal)) : null, tage: voll.length, wiegen: g.length, woche: g.filter(x => abstand(x.d, heute) < 8).length, kgWoche: null, gemessen: null };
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

/* ---------- Zielwerte ---------- */
export function makros(kcal, kg, modus) {
  const e = r5(kg * MODI[modus].eiweiss), f = r5(Math.max(kg * 0.8, kcal * 0.25 / 9));
  return { kcal: Math.round(kcal), e, f, k: Math.max(50, r5((kcal - e * 4 - f * 9) / 4)) };
}
// Aufteilung des bisherigen Ziels behalten: Die Änderung geht in die Kohlenhydrate, Fett bleibt bei mindestens 16 %
export function wieBisher(alt, kcal, kg, modus) {
  const f = Math.max(alt.f, Math.round(kcal * 0.16 / 9)), k = r5(alt.k + (kcal - alt.kcal - (f - alt.f) * 9) / 4), q = alt.e / kg;
  return q >= 1.5 && q <= 2.7 && k >= 80 ? { kcal: Math.round(kcal), e: alt.e, f, k } : makros(kcal, kg, modus);
}
// Weniger nimmt die App nie als Ziel: Frauen 1.200 kcal, Männer 1.500. Unter 18 kein Defizit, etwas Luft bleibt, weil die Formel schwankt.
export const mindestens = p => { const t = p && umsatzTeile(p); return t?.jung ? r10(t.umsatz * 0.9) : p?.g === 'w' ? 1200 : 1500; };
export function neuesZiel({ v, modus, kg, cm, alter, altes, person, frei = false }) {
  if (!v.kcal || !kg) return null;
  // Kein Defizit unter 18 oder wenn jemand für seine Größe schon leicht ist
  const jung = modus === 'abnehmen' ? !(alter >= 18) : alter > 0 && alter < 18, bmi = cm > 0 ? kg / (cm / 100) ** 2 : 0, leicht = bmi > 0 && bmi < (alter >= 65 ? 23 : 20), m = (jung || leicht) && modus === 'abnehmen' ? 'halten' : modus; let soll = v.kcal * (1 + (m === 'abnehmen' && bmi >= 27 ? -0.2 : MODI[m].faktor)); // Mit mehr Reserven darf das Defizit größer sein
  const grund = person ? umsatzTeile(person)?.grund : null, unten = Math.max(grund ? grund * (m !== 'abnehmen' || bmi < 23 ? 1.2 : bmi < 27 ? 1.1 : 1.05) : 1200, m === 'abnehmen' ? Math.min(v.kcal, mindestens(person)) : 0); soll = Math.max(soll, unten); // Nie nahe an den Grundumsatz
  const grenze = v.sicher === 'niedrig' ? 100 : 150;
  if (altes?.kcal && !frei) soll = Math.max(unten, klemme(altes.kcal + (soll - altes.kcal) * 0.6, altes.kcal - grenze, altes.kcal + grenze));
  soll = r10(soll); if (altes?.kcal && !frei && Math.abs(soll - altes.kcal) < 40) return { kcal: altes.kcal, e: altes.e, k: altes.k, f: altes.f, modus: m, jung, leicht };
  const kgE = bmi > 30 ? 30 * (cm / 100) ** 2 : kg; // Bei viel Körperfett zählt für Eiweiß und Fett nur das Gewicht bis BMI 30, sonst reichen die Kalorien nicht
  return { ...(altes?.kcal && !frei && m === modus ? wieBisher(altes, soll, kgE, m) : makros(soll, kgE, m)), modus: m, jung, leicht };
}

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
// kfa: Ergebnis von kfaHeute, wochen: wie lange die Phase schon läuft, vorher: die Phase davor, progression: Kraftentwicklung von 0 bis 100
export function empfehleModus({ modus, kg, cm, alter, g = 'm', kfa: k, wochen = 0, progression, vorher }) {
  if (alter > 0 && alter < 18) {
    if (modus === 'aufbau' && cm > 120 && kg / (cm / 100) ** 2 >= 24) return { modus: 'reko', text: 'Der Aufbau macht Pause: Du hältst jetzt dein Gewicht und wirst weiter stärker. Ein Kaloriendefizit plant die App unter 18 nicht, denn dein Körper wächst noch.' };
    return { modus: modus === 'aufbau' || modus === 'halten' ? modus : 'reko', text: 'Unter 18 plant die App kein Kaloriendefizit, denn dein Körper wächst noch.' };
  }
  const z = zielgewicht({ cm, alter, g }); if (!z || !kg || !(alter > 0)) return { modus, text: 'Trag Alter, Größe und Gewicht ein, dann schlägt die App dir ein Ziel vor.' };
  const kfa = k?.v || null, G = grenzen(g, alter, kg < z.von), q = (cm / 100) ** 2, bmi = kg / q, leicht = bmi < (alter >= 65 ? 23 : 20), cutGeht = bmi >= (alter >= 65 ? 24.5 : 21), mitte = Math.round((z.von + z.bis) / 2), oben = Math.floor((alter >= 65 ? 28 : 25) * q), halb = (G.aufbauAb + G.aufbauBis) / 2;
  const F = kfa ? `Dein Körperfett liegt ${k.grob ? 'geschätzt ' : k.mittel ? 'im Mittel der letzten Werte ' : ''}bei ${fmt(kfa, 1)} %. ` : '', messen = !kfa ? ' Mit deinem Körperfett entscheidet die App genauer als nur mit dem Gewicht.' : k.tage > 60 ? ' Schätz dein Körperfett mal wieder neu, der letzte Wert ist über zwei Monate alt.' : '';
  const bei = (p, w) => kfa ? `bei etwa ${p} % Körperfett` : `bei etwa ${w} kg`;
  if (kg < z.normVon) return { modus: 'aufbau', text: 'Für deine Größe bist du sehr leicht. Zunehmen steht jetzt vorn.' };
  if (modus === 'abnehmen') {
    if (leicht) return { modus: kfa && kfa <= G.aufbauAb ? 'aufbau' : 'reko', text: 'Du bist für deine Größe schon leicht. Ein Defizit kostet dich jetzt vor allem Muskeln.' };
    // Messwerte schwanken, darum endet eine Phase in den ersten Wochen nur bei deutlichem Abstand
    if (kfa ? kfa <= G.cutBis - (wochen < 4 ? 2 : 0) : kg <= mitte - (wochen < 4 ? 2 : 0)) return { modus: 'halten', text: `${F}Das Abnehmen ist geschafft. Jetzt zwei Wochen halten, danach kann der nächste Aufbau starten.` };
    if (wochen >= 12) return { modus: 'halten', text: 'Du bist seit zwölf Wochen im Defizit. Zwei Wochen Pause tun gut, danach geht das Abnehmen weiter.' };
    return { modus, text: `${F}Das Abnehmen läuft, Schluss ist ${bei(G.cutBis, mitte)}.${messen}`, weiter: ['Halten', bei(G.cutBis, mitte)] };
  }
  if (modus === 'aufbau') {
    // Schluss ist bei zu viel Körperfett oder an der Grenze zum Übergewicht. Das Gewicht zählt nicht, solange es vor allem Muskeln sind.
    const p = wochen < 8 ? 2 : 0, fett = kfa && kfa >= G.aufbauBis + p, schwer = kg >= oben + p && (!kfa || kfa >= halb), ende = !kfa ? `bei etwa ${oben} kg` : kg >= oben ? `bei etwa ${Math.round(halb)} % Körperfett` : `bei etwa ${G.aufbauBis} % Körperfett oder ${oben} kg`;
    if (fett || schwer) return { modus: cutGeht ? 'abnehmen' : 'reko', text: `${F}${schwer ? `Mit ${fmt(kg, 1)} kg bist du an der Grenze zum Übergewicht. ` : ''}Weiter aufbauen bringt jetzt vor allem Fett. ${cutGeht ? 'Zeit zum Abnehmen, also für einen Cut.' : 'Zum Abnehmen bist du zu leicht, darum erst mal Rekomposition.'}${messen}` };
    return { modus, text: `${F}Der Aufbau läuft, Schluss ist ${ende}. Dann ist Abnehmen dran.${messen}`, weiter: ['Abnehmen', ende] };
  }
  if (modus === 'halten' && vorher === 'abnehmen') {
    // Nach dem Cut kommt etwas Wasser zurück, darum mit Abstand zur Grenze
    const fertig = kfa ? kfa <= G.cutBis + 1.5 : kg <= mitte + 2;
    if (wochen < 2) return { modus, text: 'Kurze Pause nach dem Defizit. Dein Körper stellt sich auf mehr Essen ein.', weiter: [fertig ? 'Aufbau' : cutGeht ? 'Abnehmen' : 'Rekomposition', 'nach zwei Wochen'] };
    return fertig ? { modus: 'aufbau', text: `${F}Du bist schlank genug für den nächsten Aufbau. Mit einem kleinen Überschuss wachsen Muskeln am besten. Bist du zufrieden, wie es ist, bleib einfach bei Halten.` } : cutGeht ? { modus: 'abnehmen', text: `${F}Die Pause ist vorbei, das Abnehmen kann weitergehen.` } : { modus: 'reko', text: `${F}Die Pause ist vorbei. Zum Abnehmen bist du zu leicht, darum erst mal Rekomposition.` };
  }
  if (cutGeht && (kfa ? kfa >= G.cutAb : kg > z.normBis + 3)) return { modus: 'abnehmen', text: `${F}Etwas Fett abbauen bringt dir gerade am meisten.${messen}` };
  if (modus === 'halten') return { modus, text: `${F}${kg >= z.von && kg <= z.bis ? `Dein Gewicht passt zu deiner Größe (${z.von} bis ${z.bis} kg).` : 'Du hältst dein Gewicht. Willst du mehr Muskeln, wechsel zu Aufbau.'}` };
  // Rekomposition läuft, solange sie wirkt. Schlank genug, zu leicht oder Stillstand bei der Kraft beendet sie.
  const steht = wochen >= 8 && progression != null && progression < 60, platz = kfa ? kfa < (kg < z.von ? G.aufbauBis - 1 : halb) : kg < z.bis;
  if (kfa && kfa <= G.aufbauAb && (wochen >= 4 || !vorher)) return { modus: 'aufbau', text: `${F}Du bist schlank genug, um mit einem kleinen Überschuss schneller Muskeln aufzubauen.` };
  if (steht && platz) return { modus: 'aufbau', text: `${F}Deine Kraft steigt nach ${wochen} Wochen kaum noch. Mit etwas mehr Kalorien geht es weiter.` };
  if (steht && cutGeht) return { modus: 'abnehmen', text: `${F}Deine Kraft steigt nach ${wochen} Wochen kaum noch. Kurz abnehmen schafft Platz für den nächsten Aufbau.` };
  if (wochen >= 12 && kg < z.von && (!kfa || kfa < halb)) return { modus: 'aufbau', text: `${F}Nach ${wochen} Wochen Rekomposition bist du für deine Größe noch leicht. Mit einem kleinen Überschuss wachsen Muskeln jetzt schneller.` };
  const zeit = kg < z.von && (!kfa || kfa < halb), wann = [kfa && `bei etwa ${G.aufbauAb} % Körperfett`, zeit && 'nach zwölf Wochen', 'wenn deine Kraft stehen bleibt'].filter(Boolean);
  return { modus: 'reko', text: `${F}Rekomposition passt, solange deine Kraft steigt.${messen}`, weiter: [platz ? 'Aufbau' : 'Abnehmen oder Aufbau', wann.length > 1 ? `${wann.slice(0, -1).join(', ')} oder ${wann.at(-1)}` : wann[0]] };
}

/* ---------- Wöchentlicher Check-in ---------- */
export function checkinFaellig(e, heute, erster) { // e: { letzter, tag }
  const ab = e?.letzter || erster; return !!ab && abstand(ab, heute) >= 7;
}
export function checkinText(v, modus, altes, neu) {
  const l = [];
  if (v.einnahme) l.push(`Du hast im Schnitt ${fmt(v.einnahme)} kcal gegessen, gerechnet aus ${v.tage === 1 ? 'einem Tag' : `${v.tage} Tagen`}.`);
  if (v.kgWoche != null) l.push(Math.abs(v.kgWoche) < 0.05 ? 'Dein Gewicht ist stabil.' : `Dein Gewicht ${v.kgWoche > 0 ? 'steigt' : 'sinkt'} um ${fmt(Math.abs(v.kgWoche), 1)} kg pro Woche.`);
  else l.push(v.woche >= 3 ? 'Für den Gewichtstrend braucht die App noch ein paar Tage. Nach einem neuen Ziel oder einer Pause ändert sich zuerst das Wasser im Körper.' : 'Für den Gewichtstrend fehlen noch Einträge. Wieg dich mindestens dreimal pro Woche.');
  if (v.kcal) l.push(`Dein Verbrauch liegt bei etwa ${fmt(r10(v.kcal))} kcal${v.sicher === 'gut' ? '' : v.sicher === 'mittel' ? ', noch etwas unsicher' : ', das ist noch grob geschätzt'}.`);
  if (neu && altes) { const d = neu.kcal - altes.kcal; l.push(d ? `Darum ${d > 0 ? 'mehr' : 'weniger'}: ${fmt(Math.abs(d))} kcal ${d > 0 ? 'rauf' : 'runter'} für ${MODI[modus].name}.` : `Dein Ziel passt weiter zu ${MODI[modus].name}.`); }
  return l;
}
