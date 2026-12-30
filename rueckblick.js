// Rückblick nach jeder Runde (meist sechs Wochen): was geschafft wurde, wie sich die Kraft entwickelt hat, was stillsteht.
// Oben die Rechnung ohne Anzeige, darunter die Seiten. Farbe zeigt nur, was zählt, je Seite eine einzige. Oben kommt mit jeder Seite eine Scheibe auf die Stange.
import { plus, montag, abstand, fmt, verlauf, tonnage, vonIso, MONATE } from './logik.js';
import { GRUPPEN6 } from './momentum.js';

const mittel = l => l.reduce((a, b) => a + b, 0) / l.length;
export const WARTET = 14; // so viele Tage lang wartet der Rückblick auf der Startseite

// Welche Runde ist zuletzt zu Ende gegangen? phaseAm(Montag) kennt Zyklus und Pausen. geschafft(Montag): In dieser Woche ist nichts mehr offen.
// Zählt schon nach dem letzten Training im Deload, spätestens am Montag danach. Reine Pausenwochen gehören nicht dazu, der Wiedereinstieg schon. Fällt eine Woche aus, endet die Runde entsprechend später.
export function runde(phaseAm, heute, geschafft, weit = 3) {
  for (let i = 0; i < weit; i++) {
    const ende = plus(montag(heute), -7 * i), p = phaseAm(ende); if (p.fest || p.art !== 'deload' || !i && !geschafft(ende)) continue;
    const wochen = []; for (let mo = ende, n = 0; n < 30; n++, mo = plus(mo, -7)) { const x = phaseAm(mo); if (x.fest) break; if (x.art === 'pause') continue; wochen.unshift({ mo, art: x.art, nr: x.nr }); if (x.nr === 1 && x.art !== 'einstieg') break; }
    return wochen.length > 2 ? { id: ende, von: wochen[0].mo, bis: plus(ende, 6), wochen } : null;
  }
  return null;
}

// Kraft: je Übung das geschätzte Maximalgewicht pro Woche, die erste Woche ist 1. Fehlt eine Woche, gilt der letzte Wert weiter. Der Deload zählt nicht.
// Verglichen wird jede Übung nur mit sich selbst. Übungen, die erst später dazukamen, würden den Schnitt drücken und bleiben draußen.
export function kraft({ ws, map, kg, wochen }) {
  const w = wochen.filter(x => x.art !== 'deload'), von = w[0]?.mo, bis = w.length && plus(w.at(-1).mo, 6), l = []; if (w.length < 3) return { l, reihe: [], plus: null };
  const nr = d => w.findIndex(x => d >= x.mo && d <= plus(x.mo, 6));
  for (const u of map.values()) {
    if (['zeit', 'cardio'].includes(u.art)) continue; const p = verlauf(ws, u, kg).filter(x => !x.leicht && !x.start && x.e === 'kg' && x.d >= von && x.d <= bis && nr(x.d) >= 0); if (p.length < 2 || abstand(p[0].d, p.at(-1).d) < 13) continue;
    const je = w.map((_, i) => { const y = p.filter(x => nr(x.d) === i); return y.length ? mittel(y.map(x => x.v)) : null; }), a = je.findIndex(x => x != null); if (a > 1) continue;
    let vor = je[a]; const r = je.map(x => (vor = x ?? vor) / je[a]); l.push({ id: u.id, u, r, plus: (r.at(-1) - 1) * 100, von: p[0].satz, bis: p.filter(x => nr(x.d) === nr(p.at(-1).d)).sort((x, y) => y.v - x.v)[0].satz, n: p.length });
  }
  const reihe = l.length > 1 ? w.map((_, i) => mittel(l.map(x => x.r[i])) * 100 - 100) : [];
  return { l: l.sort((x, y) => y.plus - x.plus), reihe, plus: reihe.length ? reihe.at(-1) : null };
}

export function arbeit({ ws, map }) {
  let saetze = 0, wdh = 0; const g = Object.fromEntries(Object.keys(GRUPPEN6).map(k => [k, 0]));
  for (const w of ws) for (const e of w.ueb) { const u = map.get(e.id), n = e.saetze.filter(s => s.ok && s.w > 0); if (!u || u.art === 'cardio') continue; saetze += n.length; if (u.art !== 'zeit') wdh += n.reduce((a, s) => a + s.w, 0); for (const [k, [, t]] of Object.entries(GRUPPEN6)) if (u.prim.some(m => t.includes(m))) g[k] += n.length; }
  const [k, n] = Object.entries(g).sort((a, b) => b[1] - a[1])[0];
  return { saetze, wdh, kg: ws.reduce((a, w) => a + tonnage(w, map), 0), min: ws.reduce((a, w) => a + (w.nach || !w.start || !w.ende ? 0 : Math.min(180, Math.max(0, (w.ende - w.start) / 6e4))), 0), top: n ? { name: GRUPPEN6[k][0], n } : null };
}

// Übungen aus dem Plan, die in dieser Runde nicht vorankamen. Beim Abnehmen ist gehaltene Kraft schon gut.
export const stehen = (k, plan, modus) => k.l.filter(x => x.n >= 4 && x.plus < (modus === 'abnehmen' ? -3 : 1) && plan.tage.some(t => t.ueb.some(p => p.id === x.id))).sort((a, b) => a.plus - b.plus).slice(0, 3);

/* ---------- Seiten ---------- */
const ZAHL = ['Null', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'], wort = n => ZAHL[n] || String(n);
const tag = d => { const x = vonIso(d); return `${x.getDate()}. ${MONATE[x.getMonth()]}`; }, mz = (n, a, b) => `${fmt(n)} ${n === 1 ? a : b}`;

// Die Stange von der Seite: eine Scheibe je Woche. Wie hoch sie ist, zeigt, wie viel vom Plan geschafft wurde.
export function stange(w, { klein = false } = {}) {
  const n = w.length, b = klein ? 26 : Math.min(48, 300 / n - 5), l = klein ? 4 : 5, H = klein ? 84 : 300, m = H / 2, x0 = klein ? 34 : 46, breit = x0 + n * (b + l) + (klein ? 22 : 34);
  return `<svg class="rbstange${klein ? ' klein' : ''}" viewBox="0 0 ${breit} ${H}" role="img" aria-label="${w.map((x, i) => `Woche ${i + 1}: ${x.ist} von ${x.soll}`).join(', ')}">
    <rect x="-400" y="${m - H * .018}" width="${400 + x0}" height="${H * .036}" fill="var(--stahl)"/><rect x="${x0 - H * .05}" y="${m - H * .12}" width="${H * .034}" height="${H * .24}" rx="2" fill="var(--stahl)"/><rect x="${x0 - 3}" y="${m - H * .035}" width="${breit - x0}" height="${H * .07}" rx="2" fill="var(--stahl2)"/>
    ${w.map((x, i) => { const q = x.soll ? Math.min(1, x.ist / x.soll) : x.ist ? 1 : 0, h = H * (.42 + .56 * q), voll = q === 1, X = x0 + i * (b + l); return `<g class="rbs" style="--i:${i}">${x.ist ? `<rect x="${X}" y="${m - h / 2}" width="${b}" height="${h}" rx="${klein ? 4 : 8}" class="${voll ? 'voll' : 'halb'}"/>` : `<rect x="${X + 1}" y="${m - h / 2 + 1}" width="${b - 2}" height="${h - 2}" rx="${klein ? 4 : 8}" fill="none" stroke="var(--linie2)" stroke-width="2" stroke-dasharray="6 5"/>`}${klein ? '' : `<text x="${X + b / 2}" y="${m + 6}" class="${voll ? 'auf' : ''}" font-size="30">${x.ist}</text><text x="${X + b / 2}" y="${m + 24}" class="${voll ? 'auf' : ''}" font-size="13.5" font-weight="500">von ${x.soll}</text>`}</g>`; }).join('')}</svg>`;
}
// Oben im Blatt: Mit jeder Seite kommt eine Scheibe dazu
export const weg = (s, n) => `<span class="rbweg" role="img" aria-label="Seite ${s + 1} von ${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < s ? 'da' : i === s ? 'jetzt' : ''}"></i>`).join('')}</span>`;

const SEITE = {
  start: d => ({ f: 'blau', t: 'Rückblick', r: `<h3 class="rbtitel">${wort(d.wochen.length)} Wochen geschafft</h3><p class="rbtext">${tag(d.von)} bis ${tag(d.bis)}</p>${stange(d.wochen)}<p class="rbunten">Jede Scheibe ist eine Woche. In den kräftigen hast du alles geschafft.</p>` }),
  treu: d => ({ f: 'gelb', t: 'Durchgezogen', r: `<p class="rbzahl"><b>${d.ist}</b><span>von ${d.soll} Trainings</span></p>
    <div class="rbfeld" style="--n:${d.wochen.length}" aria-hidden="true">${d.wochen.map((w, i) => `<div>${Array.from({ length: Math.max(w.soll, w.ist) }, (_, j) => `<i class="${j < w.ist ? 'da' : ''}"></i>`).join('')}<small>${i + 1}</small></div>`).join('')}</div>
    <p class="rbtext">${d.ist >= d.soll ? 'Kein einziges ausgelassen.' : d.ist / d.soll >= .8 ? 'Das ist richtig stark.' : d.ist / d.soll >= .5 ? `${d.ist * 2 === d.soll ? 'Genau' : 'Mehr als'} die Hälfte. In der nächsten Runde ist noch Luft nach oben.` : 'Nicht jede Runde läuft rund. Ein Training weniger im Plan ist besser als viele ausgelassene.'}${d.arbeit.min > 90 ? ` Du warst ${fmt(Math.round(d.arbeit.min / 60))} Stunden im Training.` : ''}${d.extra ? ` Dazu ${d.extra === 1 ? 'kam ein Training' : `kamen ${d.extra} Trainings`} extra.` : ''}</p>` }),
  kraft: d => ({ f: 'blau', t: 'Kraft', r: `<p class="rbzahl"><b>${d.kraft.plus >= .5 ? `${fmt(d.kraft.plus, d.kraft.plus < 9.95 ? 1 : 0)} %` : d.kraft.plus > -1.5 ? 'Gehalten' : `${fmt(-d.kraft.plus, 1)} %`}</b><span>${d.kraft.plus >= .5 ? 'stärker als am Anfang' : d.kraft.plus > -1.5 ? 'hast du deine Kraft' : 'weniger Kraft als am Anfang'}</span></p>${kurve(d.kraft.reihe)}
    ${d.kraft.l.some(x => x.plus >= 1) ? `<ul class="rbliste">${d.kraft.l.filter(x => x.plus >= 1).slice(0, 3).map(x => `<li><b>${x.name}</b><span>${x.vonT}</span><span class="neu">${x.bisT}</span></li>`).join('')}</ul>` : `<p class="rbtext">${d.modus === 'abnehmen' ? 'Beim Abnehmen ist das normal. Genug Eiweiß hilft, die Kraft zu halten.' : 'Schlaf, Essen und Pausen machen hier oft den Unterschied.'}</p>`}${d.best ? `<p class="rbtext">${d.best === 1 ? 'Ein neuer Bestwert' : `${fmt(d.best)} neue Bestwerte`} in dieser Runde.</p>` : ''}` }),
  masse: d => ({ f: 'rot', t: 'Bewegt', r: `${platte(d.arbeit)}<p class="rbtext gross">${d.arbeit.top ? `Am meisten zu tun ${d.arbeit.top.name === 'Beine' || d.arbeit.top.name === 'Schultern' || d.arbeit.top.name === 'Arme' ? 'hatten deine' : d.arbeit.top.name === 'Brust' ? 'hatte deine' : 'hatte dein'} ${d.arbeit.top.name}: ${mz(d.arbeit.top.n, 'Satz', 'Sätze')}.` : ''}</p>` }),
  essen: d => ({ f: 'gruen', t: 'Ernährung', r: `<p class="rbzahl"><b>${d.essen.eiweiss}</b><span>${d.essen.eiweiss === 1 ? 'Tag' : 'Tage'} mit genug Eiweiß</span></p>
    <div class="rbtage" role="img" aria-label="Eiweiß je Tag">${d.essen.tage.map(x => `<i class="${x == null ? 'leer' : x >= .9 ? 'gut' : ''}" style="--h:${x == null ? 0 : Math.round(Math.min(1.25, Math.max(.06, x)) / 1.25 * 100)}%"></i>`).join('')}</div><p class="rbtext klein">Ein Strich ist ein Tag. Die Linie ist dein Ziel von ${fmt(d.essen.ziel)} g.</p>
    <p class="rbtext">An ${d.essen.da} von ${d.essen.tage.length} Tagen hast du dein Essen eingetragen.${d.essen.kg ? ` Dein Gewicht ging von ${fmt(d.essen.kg[0], 1)} auf ${fmt(d.essen.kg[1], 1)} kg.` : ''}</p>` }),
};
function kurve(r) {
  const B = 393, H = 190, lo = Math.min(0, ...r), hi = Math.max(lo + 2, ...r), x = i => 26 + i * (B - 60) / (r.length - 1), y = v => H - 34 - (v - lo) / (hi - lo) * (H - 62), p = r.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
  return `<svg class="rbkurve" viewBox="0 0 ${B} ${H}" role="img" aria-label="Kraft je Woche"><path d="M0 ${y(0)}H${B}" stroke="var(--linie2)" stroke-width="1.5" stroke-dasharray="2 6" stroke-linecap="round"/><path class="strich" pathLength="1" d="M${p.join('L')}" fill="none" stroke="var(--ra)" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>${r.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === r.length - 1 ? 9 : 4.5}" fill="var(--ra)"/><text x="${x(i)}" y="${H - 6}">${i ? i + 1 : 'Woche 1'}</text>`).join('')}</svg>`;
}
// Eine große Scheibe von vorn, beschriftet wie im Studio: rundherum Sätze und Wiederholungen, in der Mitte das bewegte Gewicht
function platte(a) {
  const t = a.kg / 1000, z = fmt(t, t < 10 ? 1 : 0);
  return `<svg class="rbplatte" viewBox="0 0 400 400" role="img" aria-label="${z} Tonnen bewegt, ${fmt(a.saetze)} Sätze, ${fmt(a.wdh)} Wiederholungen"><defs><path id="rbo" d="M52 200a148 148 0 0 1 296 0"/><path id="rbu" d="M33 200a167 167 0 0 0 334 0"/></defs>
    <circle cx="200" cy="200" r="194" fill="var(--tafel)" stroke="var(--ra)" stroke-width="9"/><circle cx="200" cy="200" r="124" fill="var(--eisen2)"/>
    <text class="rund"><textPath href="#rbo" startOffset="50%">${mz(a.saetze, 'Satz', 'Sätze')}</textPath></text><text class="rund"><textPath href="#rbu" startOffset="50%">${mz(a.wdh, 'Wiederholung', 'Wiederholungen')}</textPath></text>
    <text x="200" y="222" class="mitte" font-size="${z.length > 3 ? 84 : 104}">${z}</text><text x="200" y="258" class="mitte" font-size="25">${z === '1' ? 'Tonne' : 'Tonnen'} bewegt</text></svg>`;
}
export const seiten = d => ['start', 'treu', ...(d.kraft.plus != null ? ['kraft'] : []), ...(d.arbeit.kg >= 1000 ? ['masse'] : []), ...(d.essen ? ['essen'] : []), 'weiter'];
export const seite = (k, d) => SEITE[k](d);
