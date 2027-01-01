// Was heute dran ist: Wochenphase, Plan für ein Training, Vorschläge und Dauer. Gerechnet wird in steigerung.js und dauer.js.
import * as L from './logik.js';
import { MUSKELN, ARTEN, NAMENSHILFE } from './uebungen.js';
import * as SS from './supersatz.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import * as K from './kalorien.js';
import * as AK from './aktiv.js';
import * as D from './dauer.js';
import * as EZ from './ersatz.js';
import * as BF from './befinden.js';
import * as PS from './pause.js';
import * as JU from './jung.js';
import * as KT from './krafttest.js';
import * as O from './standort.js';
import { iso, fmt, esc, neuId, sym, mehrzahl, S, V, H } from './zustand.js';
import { orteDa, ortJetzt, ortHeisst, ortW, ortRaum, UM, U, voll, alleW, da, sichere, kgJetzt, jugend, planAlter } from './daten.js';
import { ohneRir, satzText, baby, jungPhase, jungUeb } from './bausteine.js';

/* ==================== Phase und Vorschläge ==================== */
export function wochenstand(mo) {
  const ws = alleW();
  // Was in Urlaub, Krankheit oder Pause fällt, ist frei. Wer trotzdem trainiert, hat es geschafft. Tage, an denen es den Plan noch nicht gab, sind nicht verpasst.
  return L.termine(S.plan, S.versch, mo)
    .map(t => {
      const w = L.erledigt(ws, t.id, mo),
        frei = !w && !!PS.am(S.pausen, t.datum);
      return { ...t, ...(w ? {} : { t: mitVorab(t.t, mo) }), w, frei, aus: t.aus || frei };
    })
    .filter(t => t.w || ((!S.plan.seit || t.datum >= S.plan.seit) && !(t.t.seit > t.datum)));
}
export function naechstes(ab) {
  for (let i = 0, mo = L.montag(ab); i < 3; i++, mo = L.plus(mo, 7)) {
    const t = wochenstand(mo).find(x => !x.aus && !x.w && x.datum >= ab);
    if (t) return t;
  }
  return null;
}
// Vor dem Start des Zyklus gab es noch keine Phasen, nachgetragene Trainings zählen dort normal
// Der Zyklus mit den Pausen darin: Freie Wochen zählen nicht mit, danach kommt der Wiedereinstieg
let pzSpeicher = null; // Neu gerechnet wird nur, wenn sich Pausen, Trainingstage, Plan oder der Tag geändert haben

const pausenBloecke = () => {
  if (!S.pausen.length) return [];
  const trainiert = alleW()
      .filter(w => w.ende && !w.start0)
      .map(w => w.datum),
    n = S.plan.tage.length,
    k = `${trainiert}|${n}|${iso()}`;
  if (pzSpeicher?.p !== S.pausen || pzSpeicher.k !== k) pzSpeicher = { p: S.pausen, k, b: PS.bloecke(S.pausen, { trainiert, n }) };
  return pzSpeicher.b;
};
export const zykMit = () => ({ ...S.zyk, pausen: pausenBloecke() });
// Neu dabei oder ab 60: In der Peak Week bleibt eine Wiederholung in Reserve, außer jemand hat die Zahl selbst gewählt
export const sachtPeak = () =>
  !S.zyk.peakHand &&
  T.sacht({ alter: S.einst.person?.alter, stufe: S.plan?.wunsch?.stufe, tage: S.plan?.seit ? L.abstand(S.plan.seit, iso()) : 0 });
// In Schwangerschaft und Stillzeit geht niemand ans Limit. Die beiden schweren Wochen heißen dann auch normal
const sanft = a => (baby() && (a === 'over' || a === 'peak') ? 'normal' : a);
export const folgeSicht = () => T.folge(S.zyk).map(sanft),
  engName = a => T.PHASEN[a].eng || T.PHASEN[a].kurz;
export const phaseAm = d => {
  const ph = jungPhase(T.phase(S.zyk.start && L.montag(d) < S.zyk.start ? { an: false, pausen: pausenBloecke() } : zykMit(), d));
  ph.art = sanft(ph.art);
  return T.mindReserve(ph, baby() ? 3 : ph.art === 'peak' && sachtPeak() ? 1 : 0);
};
// Auf der Startkarte steht klein unter dem Begriff, was er heißt: in den ersten zwölf Trainings immer, danach nur in besonderen Wochen
export const reserveKlar = ph =>
  ph.art === 'normal' && alleW().filter(w => w.ende && !w.start0).length > 11
    ? ''
    : ph.art === 'deload'
      ? 'Leichte Woche zum Erholen'
      : ph.rir === 0
        ? 'Gib alles, aber sauber'
        : `Hör auf, wenn noch ${ph.rir === 1 ? 'eine ginge' : `${ph.rir} gingen`}`;
// Kleine Batterie: so viel bleibt in Reserve. Leer heißt nichts mehr drin, voll heißt vier oder mehr
export const akku = r => (r == null ? '' : `<i class="akku a${Math.max(0, Math.min(4, Math.round(r)))}" aria-hidden="true"></i>`);
export const reserveZiel = r => (r === 1 ? 'ist eine Wiederholung in Reserve' : `sind ${r || 'keine'} Wiederholungen in Reserve`),
  reserveText = r => (r === 0 ? 'Keine Wiederholung in Reserve' : `${r} in Reserve lassen`),
  phasenMarke = (art, nr) =>
    `<span class="phase ${art}">${nr && !['einstieg', 'pause'].includes(art) ? `Woche ${nr}, ` : ''}${T.PHASEN[art].kurz}</span>`;
// Vorschlag für eine Übung aus dem Plan, passend zu Wochenphase, letzter Einheit und Gewichten am Gerät
export const phaseFuer = (d, u) => {
  const ph = phaseAm(d);
  return ph.art === 'peak' && !S.zyk.peakHand && T.freieStange(u) ? T.mindReserve(ph, 1) : ph;
};
// Weniger oder mehr Reserve muss man an den Zahlen sehen: v gilt heute, v0 wäre es sonst gewesen, n ist der Unterschied in der Reserve
function mitBefinden(u, v, v0, n, p) {
  if (ohneRir(u) || v0.art === 'neu' || v.art === 'neu') return;
  const last = x => T.last(u, x.kg, kgJetzt());
  v.saetze.forEach((x, i) => {
    const y = v0.saetze[Math.min(i, v0.saetze.length - 1)];
    if (x.kg == null || y.kg == null) return;
    if (n > 0 && last(x) > last(y)) {
      x.kg = y.kg;
      x.w = Math.min(y.w - n, T.wdhBei(u, v.basis, y.kg, i, v.rir, kgJetzt(), p));
    } else if (x.kg === y.kg && (n > 0 ? x.w >= y.w : x.w <= y.w)) x.w = y.w - n;
    x.w = Math.min(Math.max(T.DECKEL, p.bis), Math.max(1, x.w));
    const vor = v.saetze[i - 1];
    if (n > 0 && vor?.kg === x.kg) x.w = Math.min(x.w, vor.w); // Müde wird es von Satz zu Satz nicht mehr
  });
}
// Und der Satz dazu: was heute gilt und was es sonst gewesen wäre
const statt = (u, v0, v, ref) => {
  const a = v0.saetze[0],
    b = v.saetze[0],
    nur = u.art === 'zusatz' && !b.kg,
    kg =
      v.art === 'weniger'
        ? ` Nimm ${
            nur ? 'nur dein Körpergewicht' : `${fmt(b.kg, 2)} kg${u.art === 'hilfe' ? ' Hilfe' : ''}`
          }${a.kg === b.kg ? '' : ` statt ${fmt(a.kg, 2)} kg`}.`
        : '';
  return a.kg === b.kg
    ? a.w === b.w
      ? kg
      : `${kg} Darum ${b.w} statt ${a.w} Wiederholungen.`
    : v.rir > v0.rir && !kg
      ? ` ${ref.saetze.some(x => (x.kg || 0) === b.kg) ? 'Bleib bei' : 'Nimm heute'} ${
          nur ? 'deinem Körpergewicht' : `${fmt(b.kg, 2)} kg${u.art === 'hilfe' ? ' Hilfe' : ''}`
        }, die Steigerung kommt beim nächsten Mal.`
      : kg || ` ${v.text}`;
};
export const staerke = u => x => T.last(u, x.kg, kgJetzt()) * (1 + T.bisEnde(x) / 30); // damit bezug() überall dieselbe Einheit findet

export function vorschlagFuer(p, tag, datum = iso(), ohne, form) {
  const u = U(p.id),
    ph = phaseFuer(datum, u),
    f = BF.anpassen(ph, u, form),
    weg = f.weg && p.s > 2 ? 1 : 0,
    ort = ortJetzt(),
    ws = ortW(p.id, ort);
  let ref = T.bezug(ws, p.id, tag, datum, ohne, staerke(u)),
    erst = null;
  // Andere Maschine am anderen Standort: Beim ersten Mal vorsichtig aus dem anderen Studio geschätzt, danach zählt nur noch, was hier geschafft wurde
  if (ort && O.gebunden(u)) {
    const wann = O.zuletzt(alleW(), p.id, datum, ohne);
    if (ref && !ref.start) {
      ref = {
        ...ref,
        tage: Math.min(ref.tage, wann ? L.abstand(wann, datum) : 999),
        plus: O.zuwachs(alleW(), u, ort, S.einst.orte, ref.datum, datum, kgJetzt()),
      };
    } else if (!ref && !(S.gew[p.id]?.start > 0)) {
      erst = T.bezug(alleW(), p.id, null, datum, ohne);
      if (erst) {
        const x = S.gew[p.id]?.schritt || u.schritt || 2.5;
        ref = {
          ...erst,
          start: true,
          saetze: erst.saetze.map(y => ({
            ...y,
            kg: u.art === 'hilfe' ? Math.ceil((y.kg * 1.15) / x) * x : Math.max(Math.min(y.kg, x), Math.floor((y.kg * 0.85) / x) * x),
          })),
        };
      }
    }
  }
  const rechne = rir =>
      T.vorschlag({ u, p: weg ? { ...p, s: p.s - 1 } : p, ref, ph: { ...ph, rir, basis: ph.rir }, g: S.gew[p.id], koerper: kgJetzt() }),
    v0 = form && f.rir !== ph.rir ? rechne(ph.rir) : null,
    v1 = rechne(f.rir),
    v = v0?.rir === v1.rir ? structuredClone(v0) : v1,
    warum = form ? BF.grund({ ...f, rir: v0 ? v.rir : f.rir }, { ...ph, rir: v0 ? v0.rir : ph.rir }, form, weg) : '';
  if (v0 && v.rir !== v0.rir) mitBefinden(u, v, v0, v.rir - v0.rir, p);
  if (weg) v.weg = 1; // Den Satz hat die App gestrichen, er fehlt im Momentum nicht
  if (v.art === 'variante' && nochZuSchwer(u, datum)) {
    v.art = 'limit';
    v.text = `${v.text.split('. ')[0]}. Lass jetzt drei Sekunden lang ab, dann klappt bald auch die schwerere Übung.`;
  }
  // Zwei Wochen lang keine Wiederholung mehr bei gleichem Gewicht: Hinweis statt der üblichen Zeile. Nach der leichten Woche sind weniger gewollt, dann nicht.
  if (
    !warum &&
    !p.hand &&
    ref &&
    !erst &&
    !(ref.plus > 0) &&
    ['wdh', 'halten'].includes(v.art) &&
    !['zeit', 'cardio'].includes(u.art) &&
    !['deload', 'einstieg'].includes(ph.art) &&
    jugend() !== 2 &&
    !baby() &&
    !((S.w.get(ref.id)?.rir ?? ph.rir) < ph.rir)
  ) {
    const n = T.stehtSeit(ws, p.id, ref, datum, ohne),
      k = Math.min(v.saetze.length, ref.saetze.length),
      plus = v.saetze.slice(0, k).reduce((a, x, i) => a + ((x.kg || 0) === (ref.saetze[i].kg || 0) ? x.w - ref.saetze[i].w : 0), 0);
    if (n) {
      v.steht = n;
      v.text = `Seit ${n} Wochen keine Steigerung. ${
        plus > 0
          ? v.saetze.slice(0, k).some((x, i) => x.w - ref.saetze[i].w > 1)
            ? 'Mach heute ein paar Wiederholungen mehr.'
            : 'Mach heute eine Wiederholung mehr.'
          : plus === 0
            ? 'Versuch im ersten Satz eine mehr.'
            : 'Achte auf Schlaf, Essen und Pausen.'
      }`;
    }
  }
  // Bei Muskelkater oder müde: erst der Grund, dann was sich ändert
  if (warum) {
    v.tf = 1;
    if (f.rir > ph.rir) v.schon = true;
    v.text = `${warum}${!ref ? '' : v0 && v.art !== 'neu' && v0.art !== 'neu' && !ohneRir(u) ? statt(u, v0, v, ref) : ` ${v.text}`}`;
    if (v.schon && v.art === 'wdh') v.art = 'halten';
  }
  if (v.art === 'neu' && !ohneRir(u) && p.bis > p.von) for (const x of v.saetze) x.wb = p.bis; // Ohne Verlauf kennt die App die Wiederholungen nicht, dann steht überall der Bereich statt einer Zahl
  if (erst) {
    v.art = 'neu';
    v.geschaetzt = 1;
    v.text = `Erstes Mal in ${ortHeisst(ort)}: vorsichtig geschätzt. Pass das Gewicht an, wenn es nicht passt.`;
  }
  if (p.hand) {
    // Vor dem Start selbst eingestellt: Das Gewicht bleibt, der Rest geht mit dem Befinden mit
    const n = warum && !ohneRir(u) ? f.rir - ph.rir : 0;
    v.saetze = p.hand.map(x => ({ ...x, ...(n && x.w > 0 ? { w: Math.max(1, x.w - n) } : {}) }));
    v.art = 'halten';
    const h0 = p.hand[0]?.kg,
      hl = kg => T.last(u, kg, kgJetzt());
    v.basis =
      !ohneRir(u) && p.hand.every(x => x.kg != null && x.w > 0 && hl(x.kg) > 0)
        ? { kg: h0, t: p.hand.map(x => T.umrechnen(x.w + ph.rir, hl(x.kg), hl(h0))) }
        : null;
    if (weg && v.saetze.length > 2) v.saetze.pop();
    else delete v.weg;
    if (!(n > 0)) delete v.schon;
    v.text = n
      ? `${BF.grund(f, ph, form, v.weg)} Darum ${
          Math.abs(n) === 1 ? 'eine Wiederholung' : `${Math.abs(n)} Wiederholungen`
        } ${n > 0 ? 'weniger' : 'mehr'}, als du eingestellt hast.`
      : `${warum ? `${warum} Sonst wie` : 'So hast'} ${warum ? 'du es eingestellt hast' : 'du es vor dem Start eingestellt'}.`;
  }
  return v;
}
export const wbVon = x => (x.wb && !x.ok && !x.hand && x.w === (x.plan ?? x.w) ? x.wb : x.w);
export function vorgabe(u, l) {
  const a = l[0];
  if (!a) return '';
  if (!(a.w > 0)) return '–';
  if (ohneRir(u)) {
    const w = l.map(x => x.w).filter(x => x > 0),
      x = Math.min(...w),
      y = Math.max(...w),
      eins = l.every(z => (z.kg || 0) === (a.kg || 0));
    return x === y && eins ? satzText(u, a) : satzText(u, { w: x === y ? x : `${x}–${y}`, kg: eins && u.art === 'zeit' ? a.kg : 0 });
  }
  if (a.kg == null) return mehrzahl(l.length, 'Satz', 'Sätze');
  const g = l.filter(x => x.kg != null && x.w > 0),
    k0 = Math.min(...g.map(x => x.kg)),
    k1 = Math.max(...g.map(x => x.kg)),
    von = Math.min(...g.map(x => x.w)),
    bis = Math.max(...g.map(wbVon)),
    t = von === bis ? `${von}` : `${von}–${bis}`;
  return u.art === 'zusatz' && !k1 ? `${t} Wdh.` : `${k0 === k1 ? fmt(k0, 2) : `${fmt(k0, 2)}–${fmt(k1, 2)}`} × ${t}`;
}
// Für die Dauer zählt, was heute wirklich dran ist. So steht auf der Startkarte dasselbe wie im Training.
export const soHeute = (p, v) => ({
  ...p,
  s: v.saetze.length,
  w: v.saetze.reduce((a, x) => a + (x.w || 0), 0) / v.saetze.length || undefined,
});

// Auf „Heute“ steht nur eine kleine Zeile. Die ganze Liste mit „Ändern“ liegt unter Plan, Training.
export const vorKey = (x, h) => `v|${x.mo || L.montag(x.datum || h)}|${x.id}`;

/* ---------- Wiederholungen und Sätze wählen ---------- */
// Der Bereich gilt für alles, was sich mit Gewicht steuern lässt. Halten, Cardio und reine Körperübungen bleiben, wie sie sind.
export const BEREICHE = [
    [5, 8, 'Schwer, mehr Kraft'],
    [8, 12, ''],
    [15, 20, 'Leichter, mehr Ausdauer'],
  ],
  bereiche = (j = jugend() || baby()) => (j ? BEREICHE.slice(1) : BEREICHE);
export const mitBereich = p => {
  const u = U(p.id);
  return !ohneRir(u) && !(u.ohne && !(S.gew[p.id]?.start > 0));
};
// Beim Tauschen und Hinzufügen gilt der selbst gewählte Bereich weiter, die Zahl der Sätze bleibt
export const bereichStand = () => {
  const b = S.einst.bereich;
  return b?.von
    ? `${nurKoerper() ? 'Je nach Übung' : `${b.von} bis ${b.bis} Wiederholungen`}, ${b.s ? mehrzahl(b.s, 'Satz', 'Sätze') : 'Sätze wie im Plan'}`
    : 'Wie im Plan';
};
export const meinBereich = p => {
  const b = S.einst.bereich;
  return b?.von && b.bis && mitBereich(p) ? { ...p, von: b.von, bis: b.bis } : p;
};
export const bereichAuf = (l, b) =>
  l.map(p => {
    const { hand, ...x } = p;
    if (mitBereich(p)) {
      x.von = b.von;
      x.bis = b.bis;
    }
    if (b.s && U(p.id).art !== 'cardio') x.s = b.s;
    return x;
  });
export function bereichWahl(a, b, D = '', j) {
  return `<div class="bwahl">${bereiche(j)
    .map(
      ([v, z, t]) =>
        `<button data-a="${a}" ${D} data-k="b" data-w="${v}" aria-pressed="${b.von === v && b.bis === z}"><b>${v}–${z}</b><small ${v === 8 ? 'class="gold"' : ''}>${v === 8 ? 'Empfohlen' : t}</small></button>`
    )
    .join('')}</div>`;
}
export const satzWahl = (a, w, D = '') =>
  [1, 2, 3]
    .map(
      n =>
        `<button data-a="${a}" ${D} data-k="s" data-w="${n}" aria-pressed="${w === n}"><b>${n}</b><small>${n === 1 ? 'Satz' : 'Sätze'}</small></button>`
    )
    .join('');
export const stufen = (a, an, l) =>
  `<div class="stufen" role="group" aria-label="Ansicht">${l
    .map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === an}">${t}</button>`)
    .join('')}</div>`;

// Im Deload, im Wiedereinstieg, in Schwangerschaft und Stillzeit rät die App nie zu mehr Sätzen
export const leichteWoche = h => baby() || ['deload', 'einstieg'].includes(phaseAm(h).art);
const phaseSeit = () => S.einst.modusSeit || S.einst.zielSeit;
export const phasenWochen = () => (phaseSeit() ? Math.floor(L.abstand(phaseSeit(), iso()) / 7) : 0);

export const satzZahl = w => w.ueb.reduce((a, e) => a + e.saetze.filter(s => s.ok).length, 0);
// Vergangene Tage vergleicht die App mit dem Ziel und der Phase von damals, heute und später mit denen von jetzt. Unter 18 gilt auch dort das Minimum.
export const damals = d => (S.einst.ziel && d < iso() ? K.zielDamals(S.einst.ziele, d) : null),
  modusAm = d => damals(d)?.modus || S.einst.modus;
// Merkt sich, ab wann wie viele Trainings geplant waren
export function sollMerken(h = iso()) {
  const s = AK.sollNeu(S.soll, S.plan, h, !alleW().some(w => w.ende && !w.start0));
  if (s !== S.soll) {
    S.soll = s;
    sichere('soll');
  }
}

/* ==================== Laufendes Training und Dauer ==================== */
export const dauer = w => {
  const m = Math.max(1, Math.round((w.ende - w.start) / 6e4)),
    h = Math.floor(m / 60),
    r = m % 60;
  return `${h ? `${h} Std.` : ''}${h && r ? ' ' : ''}${r ? `${r} Min.` : ''}`;
};
// Die Suche kennt auch Namen, die viele im Studio sagen: Preacher Curls, Kabelturm, Lat Pulldown
let rufSpeicher = null;
const rufnamen = u =>
  `${
    (rufSpeicher ||= Object.entries(NAMENSHILFE).reduce((m, [n, id]) => m.set(id, `${m.get(id) || ''} ${n}`), new Map())).get(u.id) || ''
  } ${u.gruppe === 'ka' ? 'Kabelturm' : ''}`;
export function filtere(l, q, g, m) {
  const t = L.norm(q).split(' ').filter(Boolean);
  return l.filter(
    u =>
      (!g || (g === 'ohne' ? u.ohne : u.gruppe === g)) &&
      (!m || u.prim.includes(m)) &&
      t.every(x => L.norm(`${voll(u)} ${[...u.prim, ...u.sek].map(y => MUSKELN[y][0]).join(' ')} ${rufnamen(u)}`).includes(x))
  );
}

export function neueUebung(id, p) {
  const u = U(id),
    a = S.aktiv;
  p = jungUeb(p || meinBereich({ id, s: u.art === 'cardio' ? 1 : 3, von: u.von, bis: u.bis, p: u.pause }));
  const v = vorschlagFuer(p, a?.tag, a?.datum, a?.id, a?.form),
    null0 = ['zusatz', 'zeit', 'cardio'].includes(u.art);
  return {
    id,
    s: p.s,
    von: p.von,
    bis: p.bis,
    p: p.p,
    ...SS.mit(p),
    rir: v.rir,
    ...(v.schon ? { schon: true } : {}),
    ...(v.weg ? { weg: 1 } : {}),
    ...(v.tf ? { tf: 1 } : {}),
    ...(v.mind ? { mind: v.mind } : {}),
    ...(p.hand ? { hand: p.hand } : {}),
    art: v.art,
    text: v.text,
    basis: v.basis,
    ...(v.geschaetzt ? { kgs: v.saetze[0].kg } : {}),
    saetze: v.saetze.map(x => ({ kg: x.kg ?? (null0 ? 0 : null), w: x.w, plan: x.w, ...(x.wb ? { wb: x.wb } : {}), ok: false })),
  };
}

/* ---------- Mehrere Standorte ---------- */
// Was es am Standort nicht gibt, ersetzt die App: erst die eigene Wahl, sonst der beste Vorschlag. Im Plan selbst ändert sich nichts.
export function ortPlan(l) {
  const x = orteDa() ? ortRaum() : null;
  if (!x) return l;
  const heim = ortJetzt() === O.stamm(S.einst.orte),
    da0 = l.map(p => p.id);
  return l.map(p => {
    let id = x.ersatz[p.id];
    if (id && (!UM.has(id) || S.uaus.includes(id))) id = null;
    if (!id && !heim && S.uaus.includes(p.id)) id = EZ.ersatz(U(p.id), da(), { heute: da0, ort: EZ.ortVon(S.plan, U) }).l[0]?.u.id;
    return id && id !== p.id && !da0.includes(id) ? { ...ersatzPlan(id, p), fuer: p.id } : p;
  });
}
export const ortUebung = p => ({ ...neueUebung(p.id, p), ...(p.fuer ? { fuer: p.fuer } : {}) });
// Vor der ersten Übung für einen Muskel zwei leichte Sätze. Nur ein Hinweis, gespeichert und gezählt wird nichts. Er bleibt bis zum letzten Satz stehen, sonst rutschen beim Abhaken alle Zeilen hoch.
export function aufwaermZeile(e, i, u, s) {
  const a = S.aktiv;
  if (
    a.nach ||
    a.bearb ||
    a.phase === 'deload' ||
    !AB.offen(e) ||
    u.prim[0] === 'ba' ||
    D.warm(
      u,
      a.ueb.slice(0, i).map(y => U(y.id))
    )
  )
    return '';
  const l = T.aufwaermen(u, s?.kg, S.gew[e.id]);
  return l.length
    ? `<p class="leise klein" style="margin-top:6px">Zum Aufwärmen: ${l.map(([kg, w]) => satzText(u, { kg, w })).join(', dann ')}. Nicht eintragen.</p>`
    : '';
}

export function rekorde(w) {
  const l = [];
  for (const id of new Set(w.ueb.map(e => e.id))) {
    const u = U(id);
    if (['cardio'].includes(u.art)) continue;
    if (['deload', 'einstieg'].includes(w.phase)) continue;
    const alle = L.verlauf(
        ortW(id, orteDa() ? O.vonW(w, S.einst.orte) : null).filter(
          x => x.id !== w.id && (x.datum < w.datum || (x.datum === w.datum && (x.start || 0) < (w.start || 0)))
        ),
        u,
        S.kg
      ),
      vor = alle.filter(x => !x.leicht),
      jetzt = L.verlauf([{ ...w, ende: w.ende || 1 }], u, S.kg)[0];
    if (
      vor.length &&
      jetzt &&
      jetzt.e === vor[0].e &&
      !alle.some(x => x.saetze.some(s => L.stark(u, s, jetzt.satz))) &&
      (u.ohne && jetzt.e === 'Wdh.' ? mehrWdh(vor, jetzt) : jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01)
    )
      l.push(`${u.name}: ${satzText(u, jetzt.satz)}`);
  }
  return l;
}

// Neuer Plan: Tage, die es schon gab, behalten ihre Kennung. So zählt weiter, was diese Woche schon trainiert ist.
export function tagIds(tage) {
  const frei = [...S.plan.tage],
    hol = f => {
      const i = frei.findIndex(f);
      return i < 0 ? null : frei.splice(i, 1)[0].id;
    },
    l = tage.map(t => hol(x => x.name === t.name));
  return tage.map((t, i) => ({ ...t, id: l[i] || hol(x => x.wtag === t.wtag) || neuId() }));
}

/* ==================== Nur für ein Training geändert ==================== */
// Was vor dem Start nur für ein Training geändert wurde, liegt in S.plan.vorab unter „Montag|Tag“. Der Plan selbst bleibt, wie er ist. Ändert er sich, gilt wieder der Plan.
export const planStand = t => JSON.stringify(t.ueb.map(x => [x.id, x.s, x.von, x.bis, x.ss])),
  vorabVon = (mo, t) => {
    const v = t && S.plan.vorab?.[`${mo}|${t.id}`];
    return v?.b === planStand(t) ? v : null;
  };
// Ändert sich der Plan selbst durch „Immer im Plan“, bleiben die Änderungen anderer Wochen gültig
export const vorabMit = (t, tu) => {
  const alt = planStand(t);
  tu();
  const neu = planStand(t);
  for (const [k, v] of Object.entries(S.plan.vorab || {})) if (v.b === alt && k.endsWith(`|${t.id}`)) v.b = neu;
};
// Unterscheidet sich das, was für ein Training geändert wurde, wirklich vom Plan? Von Hand gesetzte Gewichte (hand) gehören nie in den Plan.
export const vorabAnders = (v, t) => {
  const f = l => JSON.stringify(l.map((x, i) => [x.id, x.s, x.von, x.bis, SS.teil(l, i)]));
  return !!v && f(v.ueb) !== f(t.ueb);
};
const mitVorab = (t, mo) => {
  const v = vorabVon(mo, t);
  return v ? { ...t, ueb: v.ueb } : t;
};
// V.startMo: die Woche der Karte, von der aus gestartet wird. Wer die Karte der nächsten Woche geändert hat, startet auch genau diese Fassung.
export const startTag = (id, d = iso()) => {
  const t = S.plan.tage.find(x => x.id === id),
    mo = L.montag(d);
  if (V.startMo && d === iso() && vorabVon(V.startMo, t)) return mitVorab(t, V.startMo);
  return t && (vorabVon(mo, t) || !L.erledigt(alleW(), id, mo) ? mitVorab(t, mo) : mitVorab(t, L.plus(mo, 7)));
};
function vorabTag(k) {
  const [, mo, ...i] = k.split('|'),
    id = i.join('|'),
    t = S.plan.tage.find(x => x.id === id);
  if (!t) return null;
  let v = vorabVon(mo, t);
  if (!v) {
    const alt = L.plus(L.montag(iso()), -7),
      l = (S.plan.vorab ||= {});
    for (const x of Object.keys(l)) if (x < alt) delete l[x];
    v = l[`${mo}|${id}`] = { b: planStand(t), ueb: structuredClone(t.ueb) };
  }
  return {
    id: k,
    name: t.name,
    ueb: v.ueb,
    v,
    t,
    set ueb_(x) {
      v.ueb = x;
    },
  };
}
export const istVorab = id => String(id).startsWith('v|'),
  planTag = id => (istVorab(id) ? vorabTag(id) : S.plan.tage.find(t => t.id === id));

/* ==================== Plan und laufendes Training anpassen ==================== */
// Selbst geändert (eig: Gewicht, Reserve, Zahl der Sätze oder Bereich, hand: Wiederholungen)? Dann rechnet die App hier nichts mehr neu.
const selbst = e => !!e.eig || e.saetze.some(s => s.ok || s.hand);
// Angefangene Übung: Mit mehr Reserve gehen auch die offenen Sätze runter, mit weniger wieder rauf, und bei „ein Satz weniger“ fällt der letzte offene weg. Fertige und von Hand eingetragene bleiben.
function mitReserve(e, a) {
  const u = U(e.id),
    ph0 = phaseFuer(a.datum, u),
    ph = { ...ph0, rir: Math.max(ph0.rir, e.mind || 0) },
    f0 = BF.anpassen(ph0, u, a.form),
    f = { ...f0, rir: Math.max(f0.rir, e.mind || 0) },
    n = ohneRir(u) ? 0 : f.rir - e.rir,
    rir = r => (n > 0 ? Math.max(r, Math.min(4, r + n)) : Math.max(0, Math.min(r, f.rir), r + n)),
    x = (w, n) => (w > 0 ? Math.max(1, w - n) : w),
    neu = {
      ...e,
      rir: f.rir,
      saetze: e.saetze.map(s => {
        if (!n || s.ok || s.hand || s.wb || (s.folgt && n < 0)) return s;
        const m = s.rir == null ? n : rir(s.rir) - s.rir;
        return {
          ...s,
          w: x(s.w, m),
          plan: x(s.plan, m),
          ...(s.rir == null ? {} : { rir: s.rir + m }),
          ...(s.v0 ? { v0: { ...s.v0, w: x(s.v0.w, m) } } : {}),
        };
      }),
    },
    l = neu.saetze,
    z = l.at(-1);
  if (f.weg && !e.weg && e.s > 2 && l.length > 2 && z && !z.ok && !z.hand) {
    l.pop();
    neu.weg = 1;
  } else if (!f.weg && e.weg) {
    delete neu.weg;
    if (z && l.length < e.s)
      l.push({
        kg: z.kg,
        w: z.ok && !z.hand ? (z.plan ?? z.w) : z.w,
        plan: z.plan ?? z.w,
        ...(z.wb && !z.ok ? { wb: z.wb } : {}),
        ...(z.folgt || z.hand ? { folgt: 1 } : {}),
        ok: false,
      });
  }
  if (f.rir > ph.rir) neu.schon = true;
  else delete neu.schon;
  if (n) nachgeregelt(neu);
  if (n || neu.weg !== e.weg) {
    neu.text0 = e.text0 ?? (e.tf ? '' : e.text);
    const zahl = l =>
        l
          .filter(s => !s.ok)
          .map(s => `${s.kg}x${s.w}`)
          .join(),
      warum = BF.grund(f, ph, a.form, neu.weg);
    neu.text = warum
      ? `${warum}${!l.some(s => !s.ok) ? '' : zahl(l) === zahl(e.saetze) ? ' Deine Zahlen bleiben.' : ' Die offenen Sätze sind angepasst.'}`
      : neu.text0
        ? neu.text0
        : `Wie geplant, ${reserveText(f.rir).replace(' lassen', '').replace('Keine', 'keine')}.`;
  }
  return neu;
}
export function aktivNeu(id) {
  const a = S.aktiv;
  if (!a || a.bearb) return;
  const ph = phaseAm(a.datum);
  a.phase = ph.art;
  a.rir = ph.rir;
  a.ueb = a.ueb
    .map(e =>
      id && e.id !== id
        ? e
        : selbst(e)
          ? mitReserve(e, a)
          : {
              ...neueUebung(e.id, { id: e.id, s: e.s, von: e.von, bis: e.bis, p: e.p, ...(e.hand ? { hand: e.hand } : {}), ...SS.mit(e) }),
              ...(e.mitkg ? { mitkg: 1 } : {}),
              ...(e.fuer ? { fuer: e.fuer } : {}),
              ...(e.kt ? { kt: e.kt } : {}),
            }
    )
    .map((e, i) => {
      const x = a.ueb[i];
      if (e !== x && x.kgs > 0 && x.id === e.id && e.saetze[0]?.kg == null) {
        e.kgs = x.kgs;
        e.text = x.text;
        e.saetze.forEach(s => {
          s.kg = x.kgs;
        });
      }
      return ktBleibt(x, e);
    });
  sichere('aktiv');
}

/* ==================== Krafttest ==================== */
// Für Geräte, an denen noch nie ein Gewicht angegeben wurde. Gerechnet wird in krafttest.js.
// e.kt hängt an der Übung im laufenden Training und überlebt so das Neuladen: s die Testsätze, kg und w was gerade eingestellt ist, ok das übernommene Gewicht. Beim Speichern des Trainings fällt es weg, Testsätze zählen nirgends mit.
const ktRegel = e => {
  const a = S.aktiv;
  return KT.regel({
    alter: S.einst.person?.alter,
    baby: baby(),
    phase: a.phase,
    kaputt: !!BF.anpassen(phaseAm(a.datum), U(e.id), a.form).weg,
    schon: e.schon,
  });
};
export const ktEin = e => ({
  u: U(e.id),
  G: T.gewichte(U(e.id), S.gew[e.id]),
  p: e,
  rir: zielRir(e),
  R: ktRegel(e),
  koerper: kgJetzt(),
  saetze: e.kt?.s || [],
});
// e.kgs hat die App beim Tauschen geschätzt, das ist noch kein angegebenes Gewicht
export const ktDa = e => {
  const a = S.aktiv,
    u = U(e.id),
    g = S.gew[e.id];
  if (a.nach || a.bearb || g?.start != null || !KT.kann(u, T.gewichte(u, g), kgJetzt())) return false;
  return (
    !a.ueb.some(y => y.id === e.id && y.saetze.some(x => x.ok || (x.kg != null && x.kg !== y.kgs))) &&
    !T.bezug(ortW(e.id), e.id, null, a.datum, a.id) &&
    !!ktRegel(e)
  );
};
export function ktRein(e, kg) {
  const { u, p, rir, koerper, saetze } = ktEin(e),
    { t, w } = KT.satz(u, p, rir, koerper, saetze.at(-1), kg);
  e.kt.ok = kg;
  e.basis = { kg, t: [t] };
  e.saetze.forEach(x => {
    if (x.ok) return;
    x.kg = kg;
    if (!x.hand) x.w = x.plan = w;
    delete x.wb;
    delete x.v0;
    delete x.kv;
  });
  e.text = `Krafttest: ${fmt(kg, 2)} ${ARTEN[u.art].kg} ${w < e.von ? 'schaffst du' : 'passt'}. Mach etwa ${w} Wiederholungen, so dass ${
    rir ? `noch ${rir} ${rir === 1 ? 'geht' : 'gehen'}` : 'keine mehr geht'
  }.`;
}
// Ändern sich Phase, Befinden oder Gerät, rechnet die App den Vorschlag neu. Das Ergebnis vom Test bleibt.
function ktBleibt(alt, e) {
  if (alt !== e && e.kt?.ok != null && !e.saetze.some(x => x.ok) && alt.saetze.every(x => x.kg === e.kt.ok))
    ktRein(e, T.gewichte(U(e.id), S.gew[e.id]).gibt(e.kt.ok));
  return e;
}

/* ==================== Übung wechseln ==================== */
export const mitPaar = x => (x?.ss ? { ss: x.ss } : {}); // im Supersatz bleibt der Platz der gleiche

export const satzMit = (u, s) =>
  ohneRir(u) || (u.art === 'zusatz' && !s.kg) ? satzText(u, s) : `${fmt(s.kg || 0, 2)} ${ARTEN[u.art].kg} × ${s.w}`;
// Sätze und Pause kommen von der alten Übung, der Bereich von der neuen. Zwischen Kraft und Ausdauer passt das nicht, dann gilt die Vorgabe.
export function ersatzPlan(id, alt) {
  const u = U(id),
    c = u.art === 'cardio',
    g = c === (U(alt.id).art === 'cardio');
  return meinBereich({ id, s: g ? alt.s : c ? 1 : 3, von: u.von, bis: u.bis, p: g ? alt.p : u.pause, ...mitPaar(alt) });
}
// Die neue Übung mit dem Vorschlag aus ihrem eigenen Verlauf. Ohne Verlauf gibt es nur dann ein Gewicht, wenn es sich ehrlich ableiten lässt.
export function alsErsatz(id, alt) {
  const u = U(id),
    v = U(alt.id),
    e = { ...neueUebung(id, ersatzPlan(id, alt)), ...mitPaar(alt) },
    da = alt.saetze?.filter(s => s.ok);
  const kg =
    e.art === 'neu' && e.saetze[0]?.kg == null
      ? EZ.startwert(v, u, da?.length ? da : L.letztes(ortW(alt.id), alt.id, S.aktiv?.id)?.saetze, S.gew[id])
      : null;
  if (kg) {
    e.kgs = kg;
    e.saetze.forEach(s => {
      s.kg = kg;
    });
    e.text = `Vorsichtig geschätzt nach ${v.name}. Pass es an, wenn es zu leicht oder zu schwer ist.`;
  }
  return e;
}

/* ==================== Zeit im Training ==================== */
// Gerechnet wird nur in dauer.js. Das eigene Tempo kommt aus den fertigen Trainings.
export const tempoAus = f => f(alleW(), U, (id, w) => planTag(w.tag)?.ueb.find(p => p.id === id)?.p ?? U(id).pause),
  tempoJetzt = () => tempoAus(D.tempo);
// Cardio dauert so lange wie beim letzten Mal, solange das zum Bereich im Plan passt
export const mitMinuten = l =>
  l.map(p =>
    U(p.id).art === 'cardio' ? { ...p, w: Math.min(p.bis, Math.max(p.von, L.letztes(alleW(), p.id)?.saetze.at(-1)?.w ?? p.von)) } : p
  );
export const dauerVon = l => D.minuten(mitMinuten(l), U, tempoJetzt()),
  dauerText = (l, vor = '') => (l.length ? `${vor}etwa&nbsp;${dauerVon(l)}&nbsp;Min.` : '');

// Steht in einst.zeit und einst.ss. Unter 16, in Schwangerschaft und Stillzeit plant die App keine Supersätze von sich aus, weil sie mehr anstrengen.
export const ssDarf = () => JU.stufe(planAlter()) < 2 && !baby(),
  zeitStand = () => (S.einst.zeit ? `${S.einst.zeit} Minuten${S.einst.ss && ssDarf() ? ', wenn nötig mit Supersätzen' : ''}` : 'Egal');

/* ==================== Supersatz und Wischen ==================== */
export const ssName = e => esc(U(e.id).name),
  ssTag = () => (S.aktiv.tag && !S.aktiv.bearb ? planTag(S.aktiv.tag) : null);
const ssAlleOk = (...l) => l.every(e => e.saetze.every(x => x.ok));
// Klammer und Wort für Listen, im fertigen Training und im Plan
export const ssKlasse = (l, i) => ({ a: 'ssa', b: 'ssb' })[SS.teil(l, i)] || '',
  ssMarke = (l, i) => (SS.teil(l, i) === 'a' ? `<b class="ssm">${sym('paar', 's')}Supersatz</b>` : '');
export const ssPlanChip = (t, i) =>
  SS.partner(t.ueb, i) >= 0
    ? `<button class="chip" data-a="ss-planweg" data-id="${t.id}" data-n="${i}">Supersatz auflösen</button>`
    : U(t.ueb[i].id).art === 'cardio'
      ? ''
      : `<button class="chip" data-a="ss-planauf" data-id="${t.id}" data-n="${i}">Supersatz mit …</button>`;

/* ==================== Sätze und Weiter ==================== */
// Die Reserve startet beim Ziel, unter 16 sind das immer mindestens drei, mit 16 und 17 mindestens eine
export const zielRir = e => AB.ziel(e, S.aktiv, JU.RESERVE[jugend()]),
  satzRir = (e, x) => AB.reserve(x, zielRir(e)),
  knapp = (x, u) => jugend() === 2 && !ohneRir(u) && x.ok && x.rir < 2 && !S.aktiv.bearb;
export const KNAPP = 'Das war fast am Limit. Nimm beim nächsten Satz weniger Gewicht, damit drei übrig bleiben.';
export const feldWert = w => (w == null ? '' : fmt(w, 2).replace(/\./g, ''));
// Geschaffte Sätze zählen mit den Zahlen, die jetzt dort stehen: Die offenen danach richten sich neu, als wären sie gleich so eingetragen worden
export const nachgeregelt = e => {
  const u = U(e.id);
  if (ohneRir(u)) return 0;
  T.gewichtZurueck(e.saetze);
  return e.saetze.reduce(
    (k, x, i) =>
      x.ok && x.w > 0 && x.kg != null
        ? T.nachregeln(e.saetze, i, e.saetze.find((y, h) => h > i && !y.ok)?.rir ?? zielRir(e), {
            u,
            g: S.gew[e.id],
            koerper: kgJetzt(),
            von: e.von,
            bis: e.bis,
            ruhig: e.schon,
          })
        : k,
    0
  );
};

// Im laufenden Training steht immer nur eine Übung da, ohne Scrollen: Satz, Zahlen und Haken liegen bei jeder Übung an derselben Stelle.
// Nachgetragene und bearbeitete Trainings behalten die Liste, dort trägt man viele Sätze auf einmal ein.
export const live = a => !!a && !a.nach && !a.bearb,
  fokusAn = () => V.training && live(S.aktiv) && !!S.aktiv.ueb[V.offen];

export const pausenSetzen = l => {
  S.pausen = l;
  sichere('pausen');
  aktivNeu();
};

/* ==================== Ohne Geräte ==================== */
export const nurKoerper = () => {
  const l = S.plan.tage.flatMap(t => t.ueb);
  return l.length > 0 && l.every(p => U(p.id).ohne);
};
// Die nächste schwerere (hoch) oder leichtere (tief) Übung, die heute nicht schon dran ist
function stufe(id, r, da = []) {
  for (let x = U(id).ohne?.[r]; x; x = U(x).ohne?.[r]) if (!da.includes(x) && !S.uaus.includes(x)) return x;
  return null;
}
export const stufeFuer = (e, auch) =>
  ['variante', 'leichter'].includes(e.art) && (auch || !e.saetze.some(s => s.ok))
    ? stufe(
        e.id,
        e.art === 'variante' ? 'hoch' : 'tief',
        S.aktiv.ueb.map(x => x.id)
      )
    : null;
// Hat die schwerere Übung in den letzten vier Wochen noch nicht geklappt, schickt die App nicht gleich wieder dorthin
const nochZuSchwer = (u, datum) => {
  const l = u.ohne?.hoch && L.letztes(alleW(), u.ohne.hoch);
  return !!l && L.abstand(l.datum, datum) <= 28 && l.saetze.every(s => s.w < 5);
};
// Bestwert ohne Gerät: mehr Wiederholungen als je zuvor mit dem gleichen Gewicht
function mehrWdh(vor, jetzt) {
  const kg = jetzt.satz.kg || 0,
    meist = x => Math.max(0, ...x.saetze.filter(s => (s.kg || 0) === kg).map(s => s.w)),
    alt = Math.max(...vor.map(meist));
  return alt ? meist(jetzt) > alt : jetzt.v > Math.max(...vor.map(x => x.v)) + 0.01;
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { fokusAn });
