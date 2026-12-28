// Mitlernende Kalorien: Verbrauch aus Essen und Gewichtstrend schätzen, Ziel wöchentlich anpassen.
import { plus, abstand, fmt, umsatzTeile } from './logik.js';

export const MODI = {
  reko: { name: 'Rekomposition', kurz: 'Gewicht halten, Muskeln aufbauen, Fett langsam senken', faktor: 0, eiweiss: 2.0 },
  aufbau: { name: 'Aufbau', kurz: 'Langsam zunehmen, etwa 1 kg im Monat', faktor: 0.08, eiweiss: 1.8 },
  halten: { name: 'Halten', kurz: 'Gewicht und Form bleiben, wie sie sind', faktor: 0, eiweiss: 1.8 },
  abnehmen: { name: 'Abnehmen', kurz: 'Fett verlieren und Muskeln behalten', faktor: -0.15, eiweiss: 2.2 },
};
const mittel = l => l.reduce((a, b) => a + b, 0) / l.length, r10 = x => Math.round(x / 10) * 10, r5 = x => Math.round(x / 5) * 5, klemme = (x, a, b) => Math.min(b, Math.max(a, x));
const KCAL_KG = 7700;

// Startwert, solange noch Daten fehlen: Formel aus Größe, Gewicht, Alter, Schritten und Trainings
export const formel = p => p && umsatzTeile(p)?.umsatz || null;

/* ---------- Verbrauch ---------- */
// tage: [{ d, kcal }], gewichte: [{ d, kg }]. Mischt Startwert und Messung nach ihrer Unsicherheit.
export function verbrauch({ tage, gewichte, start, startSd = 250, heute, fenster = 35 }) {
  const ab = plus(heute, -fenster), t = tage.filter(x => x.d >= ab && x.d < heute && x.kcal > 0), med = t.length ? [...t].sort((a, b) => a.kcal - b.kcal)[Math.floor(t.length / 2)].kcal : 0;
  const voll = t.filter(x => x.kcal >= Math.max(800, med * 0.5)), g = gewichte.filter(x => x.d >= plus(ab, -3) && x.d <= heute).sort((a, b) => a.d < b.d ? -1 : 1);
  const aus = { kcal: start || null, sd: startSd, einnahme: voll.length ? mittel(voll.map(x => x.kcal)) : null, tage: voll.length, wiegen: g.length, kgWoche: null, gemessen: null };
  if (voll.length >= 7 && g.length >= 3 && abstand(g[0].d, g[g.length - 1].d) >= 7) {
    const x = g.map(a => abstand(ab, a.d)), mx = mittel(x), my = mittel(g.map(a => a.kg)), sxx = x.reduce((a, b) => a + (b - mx) ** 2, 0), b = x.reduce((a, c, i) => a + (c - mx) * (g[i].kg - my), 0) / sxx;
    const m = mittel(voll.map(a => a.kcal)), sdE = Math.sqrt(mittel(voll.map(a => (a.kcal - m) ** 2))) / Math.sqrt(voll.length), sd = Math.hypot(0.6 / Math.sqrt(sxx) * KCAL_KG, sdE, 100);
    aus.kgWoche = b * 7; aus.gemessen = m - b * KCAL_KG; aus.sdGemessen = sd;
    if (start) { const w0 = 1 / startSd ** 2, w1 = 1 / sd ** 2; aus.kcal = (start * w0 + aus.gemessen * w1) / (w0 + w1); aus.sd = 1 / Math.sqrt(w0 + w1); } else { aus.kcal = aus.gemessen; aus.sd = sd; }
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
export function neuesZiel({ v, modus, kg, cm, alter, altes, person, frei = false }) {
  if (!v.kcal || !kg) return null;
  // Kein Defizit unter 18 oder wenn jemand für seine Größe schon leicht ist
  const jung = modus === 'abnehmen' ? !(alter >= 18) : alter > 0 && alter < 18, leicht = cm > 0 && kg / (cm / 100) ** 2 < 20, m = (jung || leicht) && modus === 'abnehmen' ? 'halten' : modus; let soll = v.kcal * (1 + MODI[m].faktor);
  const grund = person ? umsatzTeile(person)?.grund : null; if (m === 'abnehmen' && grund) soll = Math.max(soll, grund * 1.2);
  const grenze = v.sicher === 'niedrig' ? 100 : 150;
  if (altes?.kcal && !frei) soll = klemme(altes.kcal + (soll - altes.kcal) * 0.6, altes.kcal - grenze, altes.kcal + grenze);
  soll = r10(soll); if (altes?.kcal && !frei && Math.abs(soll - altes.kcal) < 40) return { kcal: altes.kcal, e: altes.e, k: altes.k, f: altes.f, modus: m, jung, leicht };
  return { ...(altes?.kcal && !frei && m === modus ? wieBisher(altes, soll, kg, m) : makros(soll, kg, m)), modus: m, jung, leicht };
}

/* ---------- Zielgewicht nach Körpergröße ---------- */
// Richtwert für Trainierende: oberer Teil des normalen BMI-Bereichs. Unter 18 keine Angabe.
export function zielgewicht({ cm, alter, g = 'm' }) {
  if (!(cm > 120) || alter > 0 && alter < 18) return null;
  const q = (cm / 100) ** 2, [a, b] = g === 'w' ? [20.5, 22.5] : [22.5, 24]; return { von: Math.round(a * q), bis: Math.round(b * q), normVon: Math.round(18.5 * q), normBis: Math.round(24.9 * q) };
}
// Welches Ziel passt? Gibt eine Empfehlung mit Begründung zurück
export function empfehleModus({ modus, kg, cm, alter, g = 'm', kfa, wochen = 0, progression }) {
  const z = zielgewicht({ cm, alter, g }), hoch = g === 'w' ? 28 : 20, tief = g === 'w' ? 20 : 14, kfT = kfa ? `Dein Körperfett liegt bei ${fmt(kfa, 1)} %. ` : '';
  if (alter > 0 && alter < 18) return { modus: modus === 'aufbau' ? 'aufbau' : modus === 'halten' ? 'halten' : 'reko', text: 'Unter 18 plant die App kein Kaloriendefizit, denn dein Körper wächst noch.' };
  if (!z || !kg || !(alter > 0)) return { modus, text: 'Trag Alter, Größe und Gewicht ein, dann schlägt die App dir ein Ziel vor.' };
  if (modus === 'abnehmen' && kg / (cm / 100) ** 2 < 20) return { modus: 'reko', text: 'Du bist für deine Größe schon leicht. Ein Defizit kostet dich jetzt vor allem Muskeln.' };
  if (kg < z.normVon) return { modus: 'aufbau', text: `Für deine Größe bist du sehr leicht. Zunehmen steht jetzt vorn.` };
  if (kfa ? kfa >= hoch : kg > z.normBis + 3) return { modus: 'abnehmen', text: `${kfT}Etwas Fett abbauen bringt dir gerade am meisten.` };
  if (kg >= z.bis && modus === 'aufbau') return { modus: 'halten', text: `Zielgewicht erreicht: ${z.von} bis ${z.bis} kg passen zu deiner Größe. Jetzt halten und die Form festigen.` };
  if (kg < z.von) {
    if (modus === 'aufbau') return { modus, text: `Bis ${z.von} kg ist noch Platz für Muskeln. Bleib beim Aufbau.` };
    if (kfa && kfa <= tief) return { modus: 'aufbau', text: `${kfT}Mit ${fmt(kg, 1)} kg hast du bei deiner Größe Platz für Muskeln. Ein kleiner Überschuss bringt dich jetzt weiter.` };
    if (wochen >= 8 && progression != null && progression < 60) return { modus: 'aufbau', text: `Deine Kraft steigt nach ${wochen} Wochen kaum noch. Mit etwas mehr Kalorien geht es weiter.` };
    return { modus: 'reko', text: `${kfT}Rekomposition passt, solange deine Kraft steigt. ${kfa ? `Ab etwa ${tief} % Körperfett` : 'Wenn deine Kraft stehen bleibt,'} lohnt sich der Wechsel zu Aufbau.` };
  }
  return { modus: modus === 'abnehmen' ? 'halten' : modus, text: `Dein Gewicht passt zu deiner Größe (${z.von} bis ${z.bis} kg).` };
}

/* ---------- Wöchentlicher Check-in ---------- */
export function checkinFaellig(e, heute, erster) { // e: { letzter, tag }
  const ab = e?.letzter || erster; return !!ab && abstand(ab, heute) >= 7;
}
export function checkinText(v, modus, altes, neu) {
  const l = [];
  if (v.einnahme) l.push(`Du hast im Schnitt ${fmt(v.einnahme)} kcal gegessen, gerechnet aus ${v.tage} Tagen.`);
  if (v.kgWoche != null) l.push(Math.abs(v.kgWoche) < 0.05 ? 'Dein Gewicht ist stabil.' : `Dein Gewicht ${v.kgWoche > 0 ? 'steigt' : 'sinkt'} um ${fmt(Math.abs(v.kgWoche), 1)} kg pro Woche.`);
  else l.push('Für den Gewichtstrend fehlen noch Einträge. Wieg dich mindestens dreimal pro Woche.');
  if (v.kcal) l.push(`Dein Verbrauch liegt bei etwa ${fmt(r10(v.kcal))} kcal${v.sicher === 'gut' ? '' : v.sicher === 'mittel' ? ', noch etwas unsicher' : ', das ist noch grob geschätzt'}.`);
  if (neu && altes) { const d = neu.kcal - altes.kcal; l.push(d ? `Darum ${d > 0 ? 'mehr' : 'weniger'}: ${fmt(Math.abs(d))} kcal ${d > 0 ? 'rauf' : 'runter'} für ${MODI[modus].name}.` : `Dein Ziel passt weiter zu ${MODI[modus].name}.`); }
  return l;
}
