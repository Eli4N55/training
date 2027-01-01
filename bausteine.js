// Bausteine für alle Seiten: Zeilen, Felder, Balken, Bilder und die 3D-Figur
import * as L from './logik.js';
import { MUSKELN, REGIONEN, GRUPPEN } from './uebungen.js';
import * as B from './bild.js';
import * as JU from './jung.js';
import { erklaerung } from './erklaerung.js';
import * as KB from './koerper.js';
import * as MA from './mahlzeit.js';
import { iso, fmt, $, $$, esc, sym, S, V, A } from './zustand.js';
import { vorbild, U, jugend, ohneKcal } from './daten.js';

/* ==================== Bausteine ==================== */
export const punkt = t => (t.endsWith('.') ? t : `${t}.`),
  escN = t => esc(t).replace(/(^| )([^\s<>]{1,12} \S{1,2})$/, '$1<span class="ganz">$2</span>'); // „Oberkörper A“ bricht nicht vor dem A um

// Handy quer: gleiche Bedingung wie in style.css. Dann stehen Diagramme in einer von zwei Spalten und die Leiste im Training rechts statt unten.
const quer = matchMedia('(orientation: landscape) and (min-width: 600px) and (max-width: 1000px) and (max-height: 500px)');
export const breite = () => {
  if (!quer.matches) return Math.max(260, Math.min(innerWidth, 560) - 32);
  const c = getComputedStyle($('#inhalt')),
    b = innerWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
  return Math.max(260, V.blatt.length ? Math.min(b, 560) : Math.floor((b - 16) / 2));
};
// iPhones melden quer auf beiden Seiten gleich viel Rand, die Kamera ist aber nur auf einer: bei 90 Grad links, bei 270 (-90) rechts. Auf der anderen reicht weniger. Ist der Winkel unbekannt, bleibt der volle Rand.
export const inselSeite = () => {
  const w = screen.orientation?.angle ?? window.orientation;
  document.documentElement.dataset.insel = w === 90 ? 'links' : w === 270 || w === -90 ? 'rechts' : '';
};
export const leisteOben = () => (quer.matches ? innerHeight : $('#pause').getBoundingClientRect().top);
// Steht in allen sechs Bereichen oben rechts
export const einstKnopf = () =>
  `<button class="rund voll einstk" data-a="blatt" data-w="einstellungen" aria-label="Einstellungen">${sym('regler')}</button>`;
export const segment = (a, w, l) =>
  `<div class="segment">${l.map(([k, t]) => `<button data-a="${a}" data-w="${k}" aria-pressed="${k === w}">${t}</button>`).join('')}</div>`;
export const chip = (a, w, t, an, x = '') =>
  `<button class="chip" data-a="${a}" data-w="${esc(w)}" aria-pressed="${!!an}" ${x}>${t}</button>`;
export const feld = (t, i, w, x = '') => `<label class="feld"><span>${t}</span><input data-i="${i}" value="${esc(w ?? '')}" ${x}></label>`;
export const zahlfeld = (t, i, w, x = '') =>
  feld(t, i, w == null ? '' : fmt(w, 2).replace(/\./g, ''), `inputmode="decimal" autocomplete="off" ${x}`);
// Aufklapper: Der Knopf bleibt stehen, darunter kommt der Inhalt dazu. In einst.auf steht, was jemand lieber offen oder zu hat. kurz: gilt nur, solange man auf der Seite bleibt.
export const klappe = (k, titel, inhalt, { kurz = false, art = '' } = {}) => {
  const auf = !!(kurz ? V.auf : S.einst.auf)?.[k];
  return `<button class="klappe ${art}" data-a="klappe" data-k="${k}" ${kurz ? 'data-kurz="1"' : ''} aria-expanded="${auf}" aria-controls="kl-${k}"><span class="t">${titel}</span>${sym('runter', 's')}</button><div id="kl-${k}" ${auf ? '' : 'hidden'}>${inhalt}</div>`;
};
// Kleines Fragezeichen neben einem Begriff. Ein Tipp zeigt darunter einen Satz, was er heißt. Der Satz muss direkt hinter dem Knopf stehen.
export const was = (k, name, satz, text = '') => {
  const auf = !!V.auf[`was${k}`];
  return `<button class="was" data-a="klappe" data-k="was${k}" data-kurz="1" aria-expanded="${auf}" aria-controls="kl-was${k}" ${text ? '' : `aria-label="Was ist ${name}?"`}><i>?</i>${text}</button><p id="kl-was${k}" class="wastext" ${auf ? '' : 'hidden'}>${satz}</p>`;
};
export const wasSs = k =>
  was(k, 'ein Supersatz', 'Zwei Übungen direkt hintereinander, erst danach kommt die Pause. Das spart Zeit.', 'Was ist ein Supersatz?');
export const muskelText = u => u.prim.map(m => MUSKELN[m][0]).join(', ');
export const ohneRir = u => ['zeit', 'cardio'].includes(u.art);
export const uhrzeit = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export const satzText = (u, s) =>
  u.art === 'cardio'
    ? `${s.w} Min.${s.kg ? `, ${fmt(s.kg, 2)} km` : ''}`
    : u.art === 'zeit'
      ? `${s.w} s${s.kg ? ` mit ${fmt(s.kg, 2)} kg` : ''}`
      : u.art === 'zusatz' && !s.kg
        ? `${s.w} Wdh.`
        : `${fmt(s.kg || 0, 2)} × ${s.w}`;
export const uebZeile = (u, a, x = '') =>
  `<li><button class="r" data-a="${a}" data-id="${u.id}">${fbild(u.id)}<span class="t">${esc(u.name)}<span>${GRUPPEN[u.gruppe]}${u.prim.length ? `, ${muskelText(u)}` : ''}</span></span>${x || sym('weiter', 's')}</button></li>`;
export const balken = (t, w, z, f) =>
  `<div><div class="kopfz"><span>${t}</span><span class="z">${fmt(w)}${z ? ` von ${fmt(z)}` : ''} g</span></div><div class="spur"><i style="width:${z ? Math.min(100, (w / z) * 100) : 0}%;background:${f}"></i></div></div>`;
export const MZ = { frueh: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snacks' };
// Übliche Aufteilung des Tagesziels, nur als Orientierung
export const MZANTEIL = { frueh: 0.25, mittag: 0.3, abend: 0.3, snack: 0.15 },
  MZSYM = { frueh: 'sonnenauf', mittag: 'sonne', abend: 'mond', snack: 'apfel' };
export const mzJetzt = () => {
  const d = new Date();
  return MA.mzUm(d.getHours() * 60 + d.getMinutes(), S.einst.mzab);
}; // Zeiten einstellbar, siehe mahlzeit.js

/* ==================== Farben und 3D-Figur ==================== */
// Schwangerschaft und Stillzeit: kein Defizit, kein Körperfettziel, kein Check-in, immer mindestens drei in Reserve
export const baby = () => L.istBaby(S.einst.person),
  BABYPAUSE = 'In Schwangerschaft und Stillzeit ändert die App dein Ziel nicht.';
const RICHTUNG = { mehr: 'auf', variante: 'auf', leichter: 'ab', stufe: 'auf', limit: 'auf', wdh: 'auf', weniger: 'ab', deload: 'ab' };
// 3D-Vorschaubild, wird erst gezeichnet, wenn es zu sehen ist
// Der arbeitende Muskel leuchtet in der gewählten Farbe. Bei Schwarz-Weiß ist er weiß, im hellen Modus schwarz
export const WAHLTON = {
  blau: '#4f9dff',
  tuerkis: '#2fd0d6',
  gruen: '#3ed285',
  orange: '#ff9a3d',
  rot: '#ff6259',
  pink: '#ff6fae',
  lila: '#b07cff',
  kreide: '#ffffff',
};
const wahlTon = () =>
  S.einst.farbe === 'kreide' && document.documentElement.dataset.licht === 'hell' ? '#1c1c1e' : WAHLTON[S.einst.farbe] || WAHLTON.blau;
export const figurTon = u => wahlTon(u) || B.FIGURTON[regionVon(u)];
export const fbild = (
  id0,
  k = 'fbild',
  ton0 = '',
  id = vorbild(id0),
  ton = ton0 || (String(id).startsWith('ei-') ? '' : wahlTon(U(id)))
) =>
  String(id).startsWith('ei-')
    ? k === 'fbild'
      ? `<span class="fbild leer">${sym('hantel')}</span>`
      : ''
    : `<img class="${k}" data-figur="${id}" data-ton="${ton}" style="--f:${B.regionFarbe(regionVon(U(id)))}" alt="" src="${bildCache.get(`${id}|${k}|${ton}`) || LEERBILD}">`;
const LEERBILD = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
  bildCache = new Map();
let figurModul = null,
  beobachter = null,
  film = null;
const figuren = () =>
  (figurModul ||= import('./figur.js').catch(e => {
    figurModul = null;
    throw e;
  }));
export function figurBilder() {
  beobachter ||= new IntersectionObserver(
    l =>
      l.forEach(e => {
        if (!e.isIntersecting) return;
        beobachter.unobserve(e.target);
        figurBild(e.target);
      }),
    { rootMargin: '150px' }
  );
  $$(`img[data-figur][src="${LEERBILD}"]`).forEach(i => beobachter.observe(i));
}
async function figurBild(i) {
  const { figur: id, ton } = i.dataset,
    k = `${id}|${i.className}|${ton}`;
  let q = bildCache.get(k);
  try {
    if (!q) {
      // Einmal gezeichnet liegt das Bild im Speicher dieser Version. So braucht nicht jeder Start das 3D-Modul und die Grafikkarte
      const v = Math.min(3, devicePixelRatio || 1),
        b = Math.round(i.clientWidth * v),
        h = Math.round(i.clientHeight * v),
        ort = `bild/${encodeURIComponent(k)}/${b}x${h}`,
        lager = await window.caches?.open(`training-${V.version}`).catch(() => null);
      q = await (await lager?.match(ort))?.text();
      if (!q) {
        const F = await figuren(),
          u = U(id);
        q = F.vorschaubild(id, u, ton || B.FIGURTON[regionVon(u)], b, h);
        if (q) lager?.put(ort, new Response(q)).catch(() => {});
      }
      if (q) bildCache.set(k, q);
    }
    if (q && i.isConnected) i.src = q;
  } catch (e) {
    console.warn(e);
  }
}
export function filmStopp() {
  film?.stopp();
  film = null;
}
export async function filmStart(id0) {
  const id = vorbild(id0);
  const c = $('.buehne canvas');
  if (!c || c.dataset.an) return;
  c.dataset.an = 1;
  const u = U(id),
    E = erklaerung(id);
  try {
    const F = await figuren();
    if (!c.isConnected) return;
    filmStopp();
    film = F.abspielen(c, id, u, figurTon(u), {
      beiTeil: (t, rund) => {
        const w = $('.buehne .wort');
        if (w && E) w.textContent = rund ? E.hin : [E.hin, 'Kurz halten', E.zurueck, 'Kurz halten'][t];
      },
      beiEnde: () => {
        const k = $('[data-a=film-an]');
        if (k) k.innerHTML = sym('spielen', 's');
      },
    });
  } catch (e) {
    console.warn(e);
    film = null;
  }
  if (!film) c.closest('.buehne').outerHTML = koerperKlein(u);
  else $('[data-a=film-an]').innerHTML = sym(film.spielt() ? 'pause' : 'spielen', 's');
}
export const koerperKlein = u => {
    const v = Object.fromEntries([...u.prim.map(m => [m, 6]), ...u.sek.map(m => [m, 1.5])]);
    return `<div class="koerper">${KB.koerperBild(v, {}, figurArt())}</div>`;
  },
  figurArt = () => ({ w: S.einst.person?.g === 'w' });

export const monatPlus = (m, r) => {
  const [j, k] = m.split('-').map(Number);
  return iso(new Date(j, k - 1 + Number(r), 1, 12)).slice(0, 7);
};

/* ==================== Regionen und Farbnamen ==================== */
// Blau, Violett und Gelb stehen für den Bereich, nicht für gut oder schlecht. Der Name steht darum einmal dabei.
export const farbNamen = (l, ganz = REGIONEN) =>
  `<p class="legende leise">${Object.entries(ganz)
    .filter(([k]) => l.includes(k))
    .map(([k, t]) => `<span><i style="background:${B.regionFarbe(k)}"></i>${t}</span>`)
    .join('')}</p>`;
export const regionVon = u => MUSKELN[u.prim[0]]?.[1] || 'g',
  prozent = a => (a == null ? '' : `${a >= 0.5 ? '+' : ''}${fmt(a, Math.abs(a) < 10 ? 1 : 0)} %`);

/* ==================== Zeilen mit Knöpfen ==================== */
export const liste = l => `<ul class="liste">${l.join('')}</ul>`,
  zeileKnopf = (a, t, u = '', x = '') =>
    `<li><button class="r" data-a="${a}" ${x}><span class="t">${t}${u ? `<span>${u}</span>` : ''}</span>${sym('weiter', 's')}</button></li>`;
export function stackKnopf(e, n) {
  const u = U(e.id),
    kg = e.saetze.findLast(s => s.ok)?.kg ?? e.saetze.find(s => !s.ok)?.kg;
  if (ohneRir(u) || u.art === 'hilfe' || kg == null || (u.ohne && !kg)) return '';
  const max = S.gew[e.id]?.max;
  return max != null && max === kg
    ? `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="">Doch mehr als ${fmt(kg, 2)} kg möglich</button>`
    : `<button class="knopf zwei" data-a="stackvoll" data-n="${n}" data-w="${kg}">${
        u.art === 'zusatz' && !kg ? 'Immer ohne Zusatzgewicht' : `${fmt(kg, 2)} kg ist das höchste Gewicht`
      }</button>`;
}
export const stellZeile = (t, a, k, v) =>
  `<div class="zeile" style="min-height:56px"><span>${t}</span><button class="rund voll" data-a="${a}" data-k="${k}" data-r="-1" aria-label="${t} weniger">${sym('minus', 's')}</button><b class="z" style="width:36px;text-align:center;font-size:21px">${v}</b><button class="rund voll" data-a="${a}" data-k="${k}" data-r="1" aria-label="${t} mehr">${sym('plus', 's')}</button></div>`;

/* ==================== Aktionen ==================== */
Object.assign(A, {
  /* 3D-Figur */
  'film-an': (_, el) => {
    if (film) el.innerHTML = sym(film.um() ? 'pause' : 'spielen', 's');
  },
  'film-langsam': (_, el) => el.setAttribute('aria-pressed', !!film?.langsam()),
  'film-seite': () => film?.wenden(),
});

export const jungPhase = ph => {
    const r = JU.RESERVE[jugend()];
    return r ? { ...ph, rir: Math.max(r, ph.rir), min: r } : ph;
  },
  jungUeb = p => (jugend() === 2 ? JU.uebung(p, U(p.id), S.plan?.wunsch?.stufe === 'geuebt') : p);
export const breitJung = t => (ohneKcal() && t === 'Eiweiß' ? ' style="grid-column:span 2"' : '');
