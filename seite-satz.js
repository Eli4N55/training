// Ein Satz im laufenden Training: Anzeige, Gewicht, Wiederholungen und Reserve ändern
import * as L from './logik.js';
import { ARTEN } from './uebungen.js';
import * as B from './bild.js';
import * as AB from './ablauf.js';
import * as T from './steigerung.js';
import { fmt, zahl, $, $$, esc, sym, S, V, BL, A, I, W, H } from './zustand.js';
import { U, sichere, aktivBald, toast, kgJetzt, jugend } from './daten.js';
import { ohneRir, baby } from './bausteine.js';
import {
  phaseAm,
  akku,
  vorschlagFuer,
  bereiche,
  mitBereich,
  vorabMit,
  ssName,
  zielRir,
  satzRir,
  knapp,
  KNAPP,
  feldWert,
  nachgeregelt,
  live,
  fokusAn,
} from './vorschlag.js';
import { zeichne, blatt, oeffne, alleZu, ruhig } from './zeichnen.js';
import { ohneKg } from './seite-geraete.js';
import { sag } from './pausenuhr.js';
import { ktZeigen } from './seite-krafttest.js';

/* ==================== Eingaben im Satz ==================== */
// Neues Gewicht für Satz j: Die offenen Sätze danach gehen mit, die Wiederholungen werden passend umgerechnet. Zurück beim ersten Gewicht steht wieder der erste Vorschlag (v0).
function kgSetzen(e, j, kg) {
  const x = e.saetze[j],
    alt = x.kg ?? x.kv,
    u = U(e.id);
  delete x.kv;
  e.saetze.forEach((y, i) => {
    if (i < j || (i > j && y.ok)) return;
    const war = i > j ? y.kg : alt;
    if (i === j || war === alt || war == null) {
      y.kg = kg;
      if (!x.ok) y.kgh = 1 + e.saetze.findLastIndex(s => s.ok);
    }
    if (y.ok || y.kg !== kg || y.hand || (y.folgt && x.hand) || !e.basis) return;
    delete y.folgt;
    y.v0 ??= { kg: y.kg0 ?? war, w: y.plan ?? y.w };
    delete y.kg0;
    const r = y.rir ?? zielRir(e);
    y.w = kg === y.v0.kg ? y.v0.w : T.wdhBei(u, e.basis, kg, i, r, kgJetzt(), e);
    y.w = y.plan = T.hoechstens(
      u,
      e.saetze.findLast((s, h) => h < i && s.ok && s.w > 0 && s.kg != null),
      kg,
      y.w,
      r,
      kgJetzt()
    );
    const vor = e.saetze[i - 1];
    if (vor?.kg === kg && vor.w > 0 && y.w > vor.w && (y.rir ?? 0) === (vor.rir ?? 0)) y.w = y.plan = vor.w; // Mit neuem Gewicht nie von Satz zu Satz mehr
  });
}

// Selbst eingetragene Wiederholungen gelten auch für alle offenen Sätze danach mit demselben Gewicht, solange dazwischen kein geschaffter liegt. Sätze davor und geschaffte bleiben. Das gilt auch, wenn man weniger schafft als geplant (folgt). Erst ein anderes Gewicht in einem noch nicht selbst eingetragenen Satz rechnet sie neu.
function wdhWeiter(e, j) {
  const w = e.saetze[j].w;
  e.saetze.forEach((y, i) => {
    if (i === j) y.hand = true;
    else if (i > j && !y.ok && (y.kg ?? null) === (e.saetze[j].kg ?? null) && !e.saetze.slice(j + 1, i).some(s => s.ok)) {
      y.w = y.plan = w;
      y.folgt = 1;
      delete y.hand;
      delete y.wb;
      delete y.v0;
    }
  });
}

// Genauso die Reserve. Wer mit Abstand zum Limit trainieren soll (unter 18, schwanger, Stillzeit), bekommt nie weniger als das Ziel vorgegeben.
function rirWeiter(e, j) {
  const r = Math.max(e.saetze[j].rir, jugend() || baby() ? zielRir(e) : 0);
  e.saetze.forEach((y, i) => {
    if (i > j && !y.ok) y.rir = Math.min(4, r);
  });
}

Object.assign(A, {
  schritt: ({ n, j, k, r }) => {
    const e = S.aktiv.ueb[n],
      x = e.saetze[j],
      u = U(e.id),
      G = T.gewichte(u, S.gew[e.id]),
      rauf = Number(r) > 0;
    if (k === 'rir') {
      e.eig = 1;
      const v = satzRir(e, x);
      x.rir = Math.min(4, v == null ? zielRir(e) : Math.max(0, v + Number(r)));
      rirWeiter(e, Number(j));
      if (knapp(x, u)) toast(KNAPP);
    } else if (k === 'kg' && !G.ohne && (G.schritt > 0 || G.liste)) {
      const neu = x.kg == null ? (G.min ?? 0) : rauf ? G.mehr(x.kg) : G.wenig(x.kg);
      if (neu == null)
        return toast(rauf ? `${fmt(x.kg, 2)} kg ist das höchste Gewicht an diesem Gerät.` : 'Weniger geht an diesem Gerät nicht.');
      kgSetzen(e, Number(j), neu);
      e.eig = 1;
    } else {
      const s = k === 'w' ? (u.art === 'zeit' ? 5 : 1) : u.art === 'cardio' ? 0.5 : 2.5;
      x[k] = Math.max(k === 'w' ? 1 : 0, Math.round(((x[k] || 0) + s * Number(r)) * 100) / 100);
      if (k === 'w') wdhWeiter(e, Number(j));
      else e.eig = 1;
    }
    satzGeaendert(Number(n), Number(j));
    sag(
      k === 'rir'
        ? `${AB.reserveWort(x.rir)} in Reserve`
        : `${fmt(x[k], 2)} ${
            k === 'w'
              ? ({ zeit: ['Sekunde', 'Sekunden'], cardio: ['Minute', 'Minuten'] }[u.art] || ['Wiederholung', 'Wiederholungen'])[
                  x[k] === 1 ? 0 : 1
                ]
              : ARTEN[u.art].kg
          }`
    );
  },
});
function scheibenNeu(n, j) {
  const e = S.aktiv.ueb[n],
    u = U(e.id),
    je = L.jeSeite(u, e.saetze[j].kg || 0, ARTEN[u.art].stange),
    p = $('.uebung.auf .plaettchen, .finfo .plaettchen');
  if (p) p.innerHTML = je > 0 ? B.scheibenBild(je) : '';
}

Object.assign(I, {
  satz: (v, { n, j, k }, el) => {
    const e = S.aktiv.ueb[n],
      x = e.saetze[j],
      z = zahl(v);
    if (v.trim() === '') {
      if (k === 'kg' && x.kg != null) x.kv = x.kg;
      x[k] = null;
    } else if (z >= 0 && z <= 3600) {
      if (k === 'kg') {
        kgSetzen(e, Number(j), z);
        e.eig = 1;
      } else {
        x.w = Math.round(z);
        wdhWeiter(e, Number(j));
      }
    }
    satzGeaendert(Number(n), Number(j), el);
  },
});

Object.assign(W, {
  // Was nicht geht, springt auf die gespeicherte Zahl zurück. Ein leeres Feld bleibt leer.
  satz: el => {
    const { n, j, k } = el.dataset,
      x = S.aktiv?.ueb[n]?.saetze[j];
    if (x && el.value.trim()) el.value = feldWert(x[k]);
    el.style.setProperty('--n', zeichen(el.value));
  },
});

/* ==================== Sätze und Weiter ==================== */
// Aufgeklappt ist immer nur ein Satz: der angetippte, sonst der nächste offene. V.satz hängt an den Sätzen selbst, darum stimmt es auch nach dem Verschieben oder Wechseln.
export const satzAuf = e => (V.satz?.l === e.saetze && V.satz.j < e.saetze.length ? V.satz.j : AB.satzDran(e));
const satzWorte = (u, e, x) => {
  const r = ohneRir(u) ? null : satzRir(e, x);
  return `<b>${AB.kurz(u, x)}${r == null ? '' : ','}</b>${r == null ? '' : ` <small class="ganz">${akku(r)}${AB.reserveWort(r)} in Reserve</small>`}`;
};
const satzZeilen = (u, e, x) =>
  AB.zeilen(u, ARTEN[u.art].kg, ohneKg(u, e), ohneRir(u)).map(z =>
    z.k === 'kg' && x.kg > 0 && u.art !== 'hilfe' && T.gewichte(u, S.gew[e.id]).voll(x.kg) ? { ...z, s: `${z.s}, höchstes Gewicht` } : z
  );
export const gewPlus = (u, e) =>
  u.art === 'cardio'
    ? ''
    : `<button class="gewplus" data-a="blatt" data-w="gewger" data-id="${esc(e.id)}">${sym('plus', 's')}Gewicht fehlt? Hinzufügen</button>`;
export function satzTeil(u, e, x, n, j) {
  const auf = satzAuf(e) === j,
    fest = fokusAn(),
    d = `data-n="${n}" data-j="${j}"`,
    nr = `Satz ${j + 1}`,
    taste = (z, r) =>
      `<button data-a="schritt" ${d} data-k="${z.k}" data-r="${r}" aria-label="${r > 0 ? 'Mehr' : 'Weniger'} ${z.l}, ${nr}">${sym(r > 0 ? 'plus' : 'minus')}</button>`;
  const zahlen = z =>
    z.k === 'rir'
      ? `<b>${AB.reserveWort(satzRir(e, x))}</b>`
      : `<input data-i="satz" ${d} data-k="${z.k}" inputmode="${z.k === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${feldWert(x[z.k])}" style="--n:${zeichen(feldWert(x[z.k]))}" placeholder="–" aria-label="${z.l}${z.k === 'kg' ? ` in ${z.s}` : ''}, ${nr}">`;
  const scheiben = () =>
    u.art === 'seite' || ARTEN[u.art].stange
      ? `<div class="plaettchen">${B.scheibenBild(L.jeSeite(u, x.kg || 0, ARTEN[u.art].stange))}</div>`
      : '';
  return `<div class="satz${x.ok ? ' ja' : ''}${auf ? ' auf' : j === AB.satzDran(e) ? ' dran' : ''}" ${d}><div class="skopf"><button class="szeile" data-a="satz-auf" ${d} aria-expanded="${auf}">${
    auf ? `<b>${nr}</b>` : `<span class="nr"><i class="nurvor">Satz </i>${j + 1}</span><span class="sw">${satzWorte(u, e, x)}</span>`
  }</button>${
    auf && e.saetze.length > 1 ? `<button class="sweg" data-a="satz-weg" ${d} aria-label="${nr} löschen">Löschen</button>` : ''
  }<button class="ab" data-a="satz-ok" ${d} aria-pressed="${x.ok}" aria-label="${nr} geschafft">${sym('haken')}</button></div>
    ${
      auf
        ? satzZeilen(u, e, x)
            .map(
              z =>
                `<div class="swert">${
                  z.k === 'w' && fest && wdhGeht(e)
                    ? `<button class="swdh" data-a="wdh-auf" data-n="${n}" aria-label="Wiederholungsbereich ändern, jetzt ${e.von} bis ${e.bis}">${z.n}<small>Ziel ${e.von} bis ${e.bis}${sym('runter', 's')}</small></button>`
                    : `<span>${z.n}<small data-s="${z.k}">${z.s}</small></span>`
                }<div class="steller">${taste(z, -1)}${zahlen(z)}${taste(z, 1)}</div></div>${z.k === 'kg' && !fest ? scheiben() + gewPlus(u, e) : ''}`
            )
            .join('')
        : ''
    }</div>`;
}
// Danach richtet sich die Schriftgröße im Feld, siehe --n in style.css
const zeichen = w => Math.max(3, w.length);
// Zahlen im aufgeklappten Satz und Text in den anderen, ohne neu zu zeichnen. Was sich von selbst mitändert, leuchtet kurz auf.
function werteZeigen(n, tippt) {
  const e = S.aktiv.ueb[n],
    u = U(e.id);
  ktZeigen(e, n);
  $$('.fs').forEach((z, j) => {
    const t = $('span', z),
      neu = e.saetze[j] && fsText(u, e.saetze[j]);
    if (neu && t.textContent !== neu) t.textContent = neu;
  });
  $$(`.satz[data-n="${n}"]`).forEach(z => {
    const x = e.saetze[z.dataset.j],
      t = $('.sw', z),
      r = $('.steller > b', z),
      s = $('[data-s=kg]', z);
    if (!x) return;
    if (t) {
      const neu = satzWorte(u, e, x);
      if (t.innerHTML !== neu) {
        t.innerHTML = neu;
        t.classList.remove('frisch');
        void t.offsetWidth;
        t.classList.add('frisch');
      }
    }
    $$('input', z).forEach(f => {
      if (f !== tippt) f.value = feldWert(x[f.dataset.k]);
      f.style.setProperty('--n', zeichen(f.value));
    });
    if (r) r.textContent = AB.reserveWort(satzRir(e, x));
    if (s) s.textContent = satzZeilen(u, e, x).find(y => y.k === 'kg').s;
  });
}
function satzGeaendert(n, j, tippt) {
  nachgeregelt(S.aktiv.ueb[n]);
  werteZeigen(n, tippt);
  scheibenNeu(n, j);
  aktivBald();
}

/* ---------- Eine Übung, ein fester Platz ---------- */
export const fsText = (u, x) =>
  x.kg == null || ['zeit', 'cardio', 'zusatz'].includes(u.art)
    ? AB.kurz(u, { ...x, kg: u.art === 'zusatz' || u.art === 'zeit' ? 0 : x.kg })
    : `${fmt(x.kg, 2)} ×\u00a0${x.w ?? '–'}`;
/* Wiederholungsbereich mitten im Training wechseln. Das Gewicht der offenen Sätze rechnet die App passend um, Geschafftes bleibt. */
const wdhGeht = e => live(S.aktiv) && jugend() !== 2 && mitBereich(e) && e.saetze.some(x => !x.ok);
function mitWdh(e, von, bis) {
  const u = U(e.id),
    a = S.aktiv,
    r = zielRir(e),
    ph = phaseAm(a.datum),
    p = { id: e.id, s: e.saetze.length, von, bis, p: e.p },
    fertig = e.saetze.filter(x => x.ok && x.w > 0 && x.kg != null),
    auf = e.saetze.find(x => !x.ok);
  // Woraus die App rechnet: was heute schon geschafft ist, sonst der Krafttest, sonst das letzte Mal oder das Startgewicht, sonst das Gewicht, das gerade dort steht
  const aus = l =>
    T.vorschlag({
      u,
      p,
      ref: { saetze: l, start: true, tage: 0, datum: a.datum },
      ph: { art: 'normal', rir: r, basis: r, min: ph.min, mind: ph.mind },
      g: S.gew[e.id],
      koerper: kgJetzt(),
    });
  let v = fertig.length
    ? aus(fertig.map(x => ({ kg: x.kg, w: x.w, rir: x.rir ?? r })))
    : e.kt?.ok != null && e.basis?.t?.length
      ? aus(e.basis.t.map(t => ({ kg: e.basis.kg, w: Math.max(1, Math.round(t - r)), rir: r })))
      : vorschlagFuer(p, a.tag, a.datum, a.id, a.form);
  if ((v.art === 'neu' || v.saetze[0]?.kg == null) && auf?.kg > 0)
    v = aus([{ kg: auf.kg, w: auf.wb ? Math.round((e.von + e.bis) / 2) : auf.w, rir: r }]);
  // Reicht die Kraft mit diesem Gewicht rechnerisch nicht bis in den Bereich, einen Schritt leichter. Aber nicht, wenn es dann viel zu leicht wäre.
  if (v.basis?.t?.length && v.art !== 'deload' && v.art !== 'einstieg') {
    const G = T.gewichte(u, S.gew[e.id]),
      w = (kg, i) => T.wdhBei(u, v.basis, kg, i, v.rir, kgJetzt(), p);
    for (let k = 0; k < 3; k++) {
      const kg = v.saetze[0].kg,
        l = G.leichter(kg);
      if (w(kg, 0) >= von || l == null || w(l, 0) > bis) break;
      v = { ...v, saetze: v.saetze.map((_, i) => ({ kg: l, w: Math.max(1, Math.min(bis, w(l, i))) })) };
    }
  }
  let i = 0;
  const saetze = e.saetze.map(x => {
      if (x.ok) return x;
      const y = v.saetze[Math.min(i++, v.saetze.length - 1)];
      const w = e.schon ? Math.min(bis, y.w) : y.w;
      return { kg: y.kg ?? (u.art === 'zusatz' ? 0 : null), w, plan: w, ...(y.wb ? { wb: y.wb } : {}), ok: false };
    }),
    n = saetze.find(x => !x.ok),
    kg = n?.kg;
  return {
    ...e,
    eig: 1,
    von,
    bis,
    saetze,
    basis: v.basis || e.basis,
    art: v.art === 'neu' ? 'neu' : 'halten',
    text:
      kg == null || v.art === 'neu'
        ? v.text
        : `${
            n.w < von || n.w > bis ? `Genau für ${von} bis ${bis} passt hier kein Gewicht. Mach` : `Für ${von} bis ${bis} Wiederholungen:`
          } ${n.w} mit ${fmt(kg, 2)} kg.`,
  };
}
BL.wdhwahl = ({ n }) => {
  const e = S.aktiv?.ueb[n];
  if (!e) return { t: '', r: '' };
  const u = U(e.id),
    w = (V.wdhw ||= { von: e.von, bis: e.bis }),
    l = bereiche(),
    da = l.some(x => x[0] === e.von && x[1] === e.bis) ? l : [[e.von, e.bis, 'Wie jetzt'], ...l],
    neu = w.von !== e.von || w.bis !== e.bis;
  const kg = (a, b) => {
    const x = (a === e.von && b === e.bis ? e : mitWdh(e, a, b)).saetze.find(y => !y.ok)?.kg;
    return x == null ? '' : `${fmt(x, 2)} kg`;
  };
  return {
    t: 'Wiederholungen',
    r: `<p class="leise">${ssName(e)}: Die App passt das Gewicht der offenen Sätze gleich mit an.</p>${da
      .map(
        ([a, b, t]) =>
          `<button class="wahl" data-a="wdh-w" data-n="${n}" data-w="${a}" data-k="${b}" aria-pressed="${w.von === a && w.bis === b}"><span><b>${a} bis ${b}</b><small>${t || 'Empfohlen für Muskeln'}</small></span><span class="wtermin">${kg(a, b)}</span></button>`
      )
      .join('')}`,
    f: `<div class="paar">${
      S.aktiv.tag && imPlanTag(e.id)
        ? `<button class="knopf zwei" data-a="wdh-ok" data-n="${n}" data-w="immer" ${neu ? '' : 'disabled'}>Immer so</button>`
        : ''
    }<button class="knopf" data-a="wdh-ok" data-n="${n}" data-w="heute" ${neu ? '' : 'disabled'}>Nur heute</button></div>`,
  };
};
const imPlanTag = id => S.plan.tage.find(t => t.id === S.aktiv?.tag)?.ueb.find(x => x.id === id);

Object.assign(A, {
  'wdh-auf': ({ n }) => {
    V.wdhw = null;
    oeffne('wdhwahl', { n: Number(n) });
  },
  'wdh-w': ({ w, k }) => {
    V.wdhw = { von: Number(w), bis: Number(k) };
    blatt();
  },
  'wdh-ok': ({ n, w }) => {
    const a = S.aktiv,
      e = a?.ueb[n],
      z = V.wdhw;
    if (!e || !z) return;
    const neu = mitWdh(e, z.von, z.bis),
      q = w === 'immer' && imPlanTag(e.id),
      t = q && S.plan.tage.find(x => x.id === a.tag),
      alt = q && { von: q.von, bis: q.bis };
    a.ueb[n] = neu;
    V.wdhw = V.satz = null;
    if (q) {
      vorabMit(t, () => Object.assign(q, z));
      sichere('plan');
    }
    sichere('aktiv');
    alleZu();
    zeichne();
    const kg = neu.saetze.find(x => !x.ok)?.kg;
    toast(`${q ? 'Ab jetzt' : 'Heute'} ${z.von} bis ${z.bis}${kg == null ? '' : `, mit ${fmt(kg, 2)} kg`}`, () => {
      const i = S.aktiv === a ? a.ueb.indexOf(neu) : -1;
      if (i >= 0) {
        const l = neu.saetze;
        a.ueb[i] = { ...e, saetze: l.some(x => x.ok && !e.saetze.includes(x)) ? l : e.saetze };
        V.satz = null;
        sichere('aktiv');
      }
      if (q) {
        vorabMit(t, () => Object.assign(q, alt));
        sichere('plan');
      }
      zeichne();
    });
  },
});

/* ---------- Nichts springt ---------- */
export const satzSehen = () => !fokusAn() && $('.satz.auf')?.scrollIntoView({ block: 'nearest' });
// Wird neu gezeichnet, während jemand tippt, bleiben Feld, Zahl und Schreibmarke, wie sie sind
function satzTippt() {
  const f = document.activeElement;
  if (f?.dataset?.i !== 'satz') return;
  feldFertig();
  const { n, j, k } = f.dataset,
    w = f.value,
    a = f.selectionStart,
    b = f.selectionEnd,
    id = S.aktiv?.ueb[n]?.id;
  return () => {
    const g = S.aktiv?.ueb[n]?.id === id && $(`input[data-i=satz][data-n="${n}"][data-j="${j}"][data-k="${k}"]`);
    if (!g) return;
    g.focus({ preventScroll: true });
    g.value = w;
    g.setSelectionRange(a, b);
  };
}
// Ein geschaffter Satz bleibt nie ohne Zahl zurück: Wer das Feld leert und weggeht, hat wieder den alten Wert
let feldVor = null;
const feldFertig = () => {
  const f = feldVor;
  if (!f?.x.ok || f.w == null || (f.k === 'kg' ? f.x.kg != null : f.x.w > 0)) return false;
  f.x[f.k] = f.w;
  return true;
};
$('#inhalt').addEventListener('focusin', e => {
  const { i, n, j, k } = e.target.dataset,
    x = i === 'satz' && S.aktiv?.ueb[n]?.saetze[j];
  feldVor = x ? { x, k, w: x[k] } : null;
});
$('#inhalt').addEventListener('focusout', e => {
  const { n, j } = e.target.dataset,
    da = feldFertig();
  feldVor = null;
  if (da && e.target.isConnected && S.aktiv?.ueb[n]?.saetze[j]) satzGeaendert(Number(n), Number(j));
});
$('#inhalt').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.dataset.i === 'satz') e.target.blur();
});

Object.assign(A, {
  'satz-dazu': ({ n }) => {
    S.aktiv.ueb[n].eig = 1;
    const l = S.aktiv.ueb[n].saetze,
      z = l.at(-1);
    l.push({
      kg: z?.kg ?? null,
      w: z?.w ?? 8,
      plan: z?.w ?? 8,
      ...(z?.folgt || z?.hand ? { folgt: 1 } : {}),
      kgh: 1 + l.findLastIndex(s => s.ok),
      ok: false,
    });
    if (z?.rir != null) rirWeiter(S.aktiv.ueb[n], l.length - 2);
    V.satz = null;
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    $$('.uebung.auf .satz').at(-1)?.scrollIntoView({ block: 'nearest' });
  },
  'satz-weg': ({ n, j }) => {
    const e = S.aktiv.ueb[n],
      l = e.saetze,
      i = j == null ? l.length - 1 : Number(j);
    if (l.length < 2) return;
    const [x] = l.splice(i, 1);
    e.eig = 1;
    V.satz = null;
    sichere('aktiv');
    ruhig('.uebung.auf .saetze');
    toast(`Satz ${i + 1} gelöscht`, () => {
      if (!S.aktiv?.ueb.some(y => y.saetze === l)) return;
      l.splice(i, 0, x);
      V.satz = null;
      sichere('aktiv');
      ruhig('.uebung.auf .saetze');
    });
  },
});

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { satzTippt });
