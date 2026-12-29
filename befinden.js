// Abfrage vor dem Training: Befinden und Muskelkater bestimmen, wie viele Wiederholungen heute in Reserve bleiben.
// Näher am Versagen heißt mehr Ermüdung und mehr Muskelkater (Refalo und andere 2023). Für den Muskelaufbau reichen 2 bis 3 in Reserve (ACSM 2026).
import { TEILE } from './planer.js';

export const STUFEN = [{ n: 'Kaputt', ich: 'Du bist kaputt', rir: 2 }, { n: 'Müde', ich: 'Du bist müde', rir: 1 }, { n: 'Normal', rir: 0 }, { n: 'Gut', rir: 0 }, { n: 'Top', ich: 'Du bist top drauf', rir: -1 }];
export const TEIL = { ...TEILE, waden: ['Waden', ['wa'], 'u'], innen: ['Beininnenseite', ['ad'], 'u'], aussen: ['Hüfte außen', ['ab'], 'u'], unterruecken: ['Unterer Rücken', ['ur'], 'g'], unterarm: ['Unterarme', ['ua'], 'o'] };
const anteil = (u, k) => u.prim.some(m => TEIL[k][1].includes(m)) ? 1 : u.sek.some(m => TEIL[k][1].includes(m)) ? 0.5 : 0;
const fest = u => u.art === 'zeit' || u.art === 'cardio';

// Muskeln des Tages, der mit den meisten Sätzen zuerst, bei Gleichstand der, der eher drankommt
export function muskeln(ueb, U) {
  const v = new Map(); for (const p of ueb) { const u = U(p.id); if (u.art !== 'cardio') for (const k in TEIL) if (anteil(u, k) === 1) v.set(k, (v.get(k) || 0) + p.s); }
  return [...v].sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
// Untergrenze durch Muskelkater: ab 4 von 10 bleiben mindestens 3 in Reserve, ab 8 mindestens 4 und ein Satz fällt weg. Hilft der Muskel nur mit, erst ab 8 und dann 3.
const grenze = (x, a) => a === 1 ? x >= 8 ? 4 : x >= 4 ? 3 : 0 : a && x >= 8 ? 3 : 0;
// form: { b: 0 bis 4, k: { muskel: 0 bis 10 } }
export function anpassen(ph, u, form) {
  const r = { rir: ph.rir, weg: 0, teil: null }; if (!form || ph.art === 'deload' || fest(u)) return r;
  const b = STUFEN[form.b ?? 2].rir; r.rir = b < 0 ? Math.min(ph.rir, Math.max(ph.min || 1, ph.rir + b)) : Math.max(ph.rir, Math.min(4, ph.rir + b)); if (b === 2) r.weg = 1;
  for (const [k, x] of Object.entries(form.k || {})) { const a = TEIL[k] ? anteil(u, k) : 0, g = grenze(x, a); if (a === 1 && x >= 8) r.weg = 1; if (g > r.rir) { r.rir = g; r.teil = k; } }
  if (ph.art === 'einstieg') { r.weg = 0; if (r.rir < ph.rir) r.rir = ph.rir; } // schon leichter, auch wer sich top fühlt, steigt sanft ein
  if (r.rir < ph.mind) r.rir = ph.mind;
  return r;
}
export function grund(r, ph, form, wegGeht) {
  if (r.rir === ph.rir && !(r.weg && wegGeht)) return ''; const wer = r.teil ? `${TEIL[r.teil][0]} mit Muskelkater ${form.k[r.teil]} von 10` : STUFEN[form.b].ich || 'Muskelkater';
  return `${wer}: heute ${r.rir === ph.rir ? 'ein Satz weniger' : `${r.rir} statt ${ph.rir} in Reserve${r.weg && wegGeht ? ' und ein Satz weniger' : ''}`}.`;
}
export const kurz = form => { const k = Object.entries(form.k || {}).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]); return `${STUFEN[form.b ?? 2].n}${k.length ? `, Muskelkater: ${k.map(([m, x]) => `${TEIL[m][0]} ${x}`).join(', ')}` : ', kein Muskelkater'}`; };
