// Lebensmittel suchen, scannen und mit Menge eintragen
import * as L from './logik.js';
import { HAEUFIG } from './vorlagen.js';
import * as G from './geraet.js';
import * as NW from './naehrwerte.js';
import * as MA from './mahlzeit.js';
import { iso, fmt, zahl, $, esc, neuId, sym, S, V, BL, A, I, W, H } from './zustand.js';
import { BLS, suchIndex, da, sichere, sichereF, toast, ohneKcal } from './daten.js';
import { segment, chip, feld, zahlfeld, uebZeile, MZ, mzJetzt, figurBilder, breitJung } from './bausteine.js';
import { filtere } from './vorschlag.js';
import { werteVon, quelle, schluessel, essenLaden } from './tageswerte.js';
import { zeichne, blatt, oeffne, alleZu } from './zeichnen.js';

const zuletzt = () => Object.values(S.merk).sort((a, b) => b.t - a.t);
function essenZeile(x, i, liste) {
  const m = S.merk[schluessel(x)];
  return `<li><button class="r" data-a="waehlen" data-l="${liste}" data-n="${i}"><span class="t">${esc(x.n)}<span>${esc(
    [x.marke, `${fmt(x.p.e || 0, 1)} g Eiweiß`, liste === 'zuletzt' && m ? `zuletzt ${fmt(m.g, 1)} ${x.einheit || 'g'}` : '']
      .filter(Boolean)
      .join(', ')
  )}</span></span>${
    ohneKcal() ? '' : `<span class="w">${fmt(x.p.kcal)}<small>kcal je 100 ${x.einheit || 'g'}</small></span>`
  }</button></li>`;
}

/* ==================== Suche und Menge ==================== */
Object.assign(BL, {
  suche(p) {
    return {
      t: p.rez ? 'Zutat für dein Rezept' : `Zu ${MZ[p.mz]} hinzufügen`,
      r: `<label class="suche">${sym('lupe')}<input type="search" data-i="esuche" value="${esc(p.q || '')}" placeholder="Lebensmittel suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Lebensmittel suchen"></label><div class="paar" style="margin:12px 0"><button class="knopf zwei kl" data-a="scannen" data-w="${p.mz}">${sym('scan', 's')}Barcode</button><button class="knopf zwei kl" data-a="eigenes">${sym('plus', 's')}Selbst anlegen</button></div>${
        p.rez
          ? ''
          : `<button class="knopf zwei kl awknopf" data-a="auswaerts" data-w="${p.mz}">${sym('besteck', 's')}Auswärts gegessen</button>`
      }<div id="treffer">${trefferListe(p)}</div>`,
      nach: () => {
        if (!BLS.size)
          essenLaden().then(() => {
            if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p);
          });
      },
    };
  },
  scanner(p) {
    return {
      t: 'Barcode scannen',
      r: `<div class="kamera"><video playsinline muted aria-label="Kamerabild"></video></div><p id="kamerainfo" class="leise" style="margin:12px 0" aria-live="polite">Die Kamera geht auf …</p><div class="paar"><button class="knopf zwei kl" data-a="licht" id="licht" hidden>${sym('licht', 's')}Licht</button><label class="knopf zwei kl">Foto nehmen<input type="file" accept="image/*" capture="environment" data-i="codefoto" hidden></label></div><form data-f="code" class="zeile" style="margin-top:14px;align-items:end">${feld(
        'Oder Nummer eintippen',
        'code',
        p.code,
        'inputmode="numeric" autocomplete="off" maxlength="14"'
      )}<button class="knopf zwei kl" style="min-height:50px">Suchen</button></form>`,
      nach: kameraStart,
    };
  },
  menge() {
    const m = V.menge,
      x = m.x,
      eh = x.einheit || 'g',
      l = S.merk[schluessel(x)],
      o = [
        ...new Map(
          [
            [l?.g && NW.trinkbar(x) ? NW.mengeIn(l.g, l, eh) : l?.g, 'zuletzt'],
            [x.pg, x.pn || '1 Portion'],
            [x.ganz, 'ganze Packung'],
            [100, ''],
            [200, ''],
          ].filter(([g]) => g > 0)
        ).entries(),
      ].slice(0, 5);
    return {
      t: x.n,
      r: `<p class="leise klein">${esc(
        [x.marke || (x.c && BLS.get(x.c)?.n !== x.n ? BLS.get(x.c)?.n : ''), ohneKcal() ? '' : `${fmt(x.p.kcal)} kcal je 100 ${eh}`]
          .filter(Boolean)
          .join(', ')
      )}${m.ca ? `<br>Geschätzt, kann um etwa ${fmt(m.ca)} % danebenliegen.` : ''}</p>${
        x.c || L.stimmig(x.p)
          ? ''
          : `<div class="hinweis warn" style="margin-top:10px">Kalorien und Nährwerte passen hier nicht zusammen. Vergleiche sie mit der Packung.<button class="knopf zwei kl" data-a="korrigieren">Werte ändern</button></div>`
      }
      ${
        NW.trinkbar(x)
          ? `<div style="margin-top:12px">${segment('trink-eh', eh, [
              ['g', 'Gramm'],
              ['ml', 'Milliliter'],
            ])}</div>`
          : ''
      }<div class="anzeige ${m.neu ? 'neu' : ''}" style="margin:12px 0 12px" aria-live="polite"><span class="gross" id="mg">${m.g || '0'}</span><span class="z leise" style="font-size:24px">${eh}</span></div><div class="vier" id="mw">${mengenWerte()}</div>
      <div class="chips" style="margin-top:14px">${o
        .map(
          ([g, t]) => `<button class="chip" data-a="gramm" data-w="${g}">${fmt(g, 1)} ${eh}${t ? `<small>${esc(t)}</small>` : ''}</button>`
        )
        .join('')}</div>
      <div class="tastatur" style="margin:8px 0 12px">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0']
        .map(z => `<button data-a="ziffer" data-w="${z}" ${z === ',' ? 'aria-label="Komma"' : ''}>${z}</button>`)
        .join('')}<button data-a="ziffer" data-w="x" aria-label="Löschen">${sym('loeschen')}</button></div>
      ${
        m.rez
          ? ''
          : `<div class="chips um">${Object.entries(MZ)
              .map(([k, t]) => chip('mmz', k, t, m.mz === k))
              .join('')}</div>`
      }${
        m.id
          ? '<button class="knopf weg" style="margin-top:12px" data-a="eintrag-weg">Eintrag löschen</button>'
          : x.code || x.eigen
            ? '<button class="leise" style="min-height:44px;margin-top:8px;text-decoration:underline" data-a="korrigieren">Nährwerte ändern</button>'
            : ''
      }`,
      f: `<button class="knopf" data-a="menge-ok">${m.id ? 'Änderung speichern' : m.rez ? 'Zum Rezept dazu' : 'Eintragen'}</button>`,
    };
  },
  lebensmittel() {
    const x = V.ess;
    const f = (k, t) => zahlfeld(t, 'ess', x.p[k], `data-k="${k}"`);
    return {
      t: x.id ? 'Lebensmittel ändern' : 'Lebensmittel anlegen',
      r: `${
        x.info ? `<div class="hinweis" style="margin-bottom:14px">${esc(x.info)}</div>` : ''
      }<div class="stapel">${feld('Name', 'ess', x.n, 'data-k="n" maxlength="80"')}${feld(
        'Marke',
        'ess',
        x.marke,
        'data-k="marke" maxlength="60"'
      )}<div class="segment">${['g', 'ml']
        .map(e => `<button data-a="ess-eh" data-w="${e}" aria-pressed="${(x.einheit || 'g') === e}">Angaben je 100 ${e}</button>`)
        .join(
          ''
        )}</div><div class="paar">${f('kcal', 'Kalorien (kcal)')}${f('e', 'Eiweiß in g')}</div><div class="paar">${f('k', 'Kohlenhydrate in g')}${f('f', 'Fett in g')}</div><div class="paar">${f('z', 'davon Zucker')}${f('gf', 'davon gesättigt')}</div><div class="paar">${f('b', 'Ballaststoffe in g')}${f('s', 'Salz in g')}</div><p class="leise klein">Zucker, gesättigte Fettsäuren, Ballaststoffe und Salz sind freiwillig. Leer heißt unbekannt.</p>${zahlfeld(
        `Eine Portion in ${x.einheit === 'ml' ? 'Millilitern' : 'Gramm'}, falls bekannt`,
        'ess',
        x.pg,
        'data-k="pg"'
      )}${x.code ? `<p class="leise klein">Barcode ${esc(x.code)}. Beim nächsten Scan kennt die App das Produkt.</p>` : ''}</div>`,
      f: '<button class="knopf" data-a="ess-ok">Speichern und weiter</button>',
    };
  },
});
export function waehleListe(p) {
  const l = filtere(da(), p.q || '', p.g, p.m).filter(u => u.id !== p.ausser && (p.q || p.g || !p.emp?.includes(u.id)));
  return `<ul class="liste">${
    l.map(u => uebZeile(u, 'gewaehlt', sym(p.emp ? 'tausch' : 'plus', 's'))).join('') || '<li class="r leise">Nichts gefunden</li>'
  }</ul>`;
}
const mengenWerte = () => {
  const m = V.menge,
    g = zahl(m.g) || 0,
    n = L.naehr(m.x.p, g);
  return (
    [
      ['kcal', n.kcal, 0],
      ['Eiweiß', n.e, 1],
      ['Kohlenhydrate', n.k, 1],
      ['Fett', n.f, 1],
    ]
      .slice(ohneKcal() ? 1 : 0)
      .map(([t, v, d]) => `<div${breitJung(t)}>${fmt(v, v < 10 ? d : 0)}<small>${t}</small></div>`)
      .join('') + NW.zeile(n)
  );
};
export function trefferListe(p) {
  const L1 = (V.listen = { zuletzt: [], haeufig: [], treffer: [], online: p.online || [] }),
    k = (t, l) => (l.length ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste">${l.join('')}</ul>` : '');
  if (!BLS.size) return '<p class="leise">Lebensmittelliste wird geladen …</p>';
  if (!p.q?.trim()) {
    L1.zuletzt = zuletzt().slice(0, 15);
    L1.haeufig = HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p }));
    return (
      (p.rez
        ? ''
        : k('Meine Mahlzeiten', S.mahl.map(mahlZeile)) +
          `<button class="knopf leer kl" style="margin-top:10px" data-a="rez-neu">${sym('plus', 's')}Rezept anlegen</button>`) +
      kurzListe(p, 'zuletzt', 'Zuletzt', 6) +
      kurzListe(p, 'haeufig', 'Häufig', 8)
    );
  }
  const eig = [
    ...S.eigen.map(x => ({ ...x, bonus: 3.5 })),
    ...Object.values(S.off)
      .filter(x => x.voll)
      .map(x => ({ ...x, id: x.code, bonus: 2.5 })),
    ...HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 })),
  ];
  L1.treffer = L.suche([...L.index(eig), ...suchIndex()], p.q, 120);
  const meine = p.rez ? [] : S.mahl.filter(m => m.n.toLowerCase().includes(p.q.trim().toLowerCase()));
  return `${meine.length ? `${k('Meine Mahlzeiten', meine.map(mahlZeile))}<h3 style="margin:18px 0 6px">Lebensmittel</h3>` : ''}${
    L1.treffer.length
      ? `<ul class="liste">${L1.treffer.map((x, i) => essenZeile(x, i, 'treffer')).join('')}</ul>`
      : '<p class="leise">In der Liste ist nichts Passendes.</p>'
  }${
    L1.online.length
      ? k(
          'Marken von Open Food Facts',
          L1.online.map((x, i) => essenZeile(x, i, 'online'))
        )
      : p.onlineInfo
        ? `<p class="leise" style="margin-top:14px">${esc(p.onlineInfo)}</p>`
        : ''
  }${
    L1.online.length
      ? ''
      : `<button class="knopf zwei" style="margin-top:16px" data-a="online" ${p.laedt ? 'disabled' : ''}>${p.laedt ? 'Wird gesucht …' : 'Marken online suchen'}</button>`
  }`;
}

/* ==================== Lebensmittel laden, Barcode, Online-Suche ==================== */
async function hole(url) {
  const a = new AbortController(),
    t = setTimeout(() => a.abort(), 12000);
  try {
    const r = await fetch(url, { signal: a.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}
const OFF_FELDER = 'code,product_name,product_name_de,brands,quantity,product_quantity,product_quantity_unit,serving_quantity,nutriments';
async function offHolen(code) {
  const r = await hole(`https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(code)}.json?fields=${OFF_FELDER}`);
  return r?.product && r.status !== 'failure' ? L.offProdukt(r.product, code) : null;
}
export async function gescannt(code) {
  const hier = V.blatt.at(-1),
    mz = V.blatt.at(-1)?.mz || mzJetzt(),
    info = t => {
      const e = $('#kamerainfo');
      if (e) e.textContent = t;
    };
  const eigen = S.eigen.find(x => x.code === code),
    alt = eigen || S.off[code];
  if (alt?.voll || eigen) return mengeAuf(alt, mz);
  info(`Barcode ${code} erkannt. Das Produkt wird gesucht …`);
  let p;
  try {
    p = await offHolen(code);
  } catch (e) {
    console.warn(e);
    if (V.blatt.at(-1) !== hier) return;
    V.ess = {
      n: '',
      marke: '',
      code,
      p: {},
      einheit: 'g',
      info: navigator.onLine
        ? 'Open Food Facts antwortet gerade nicht. Du kannst die Werte von der Packung eintragen.'
        : 'Kein Internet. Du kannst die Werte von der Packung eintragen.',
    };
    V.essmz = mz;
    V.blatt.pop();
    return oeffne('lebensmittel');
  }
  if (V.blatt.at(-1) !== hier) return; // Wer inzwischen zurückgegangen ist, bekommt kein Fenster mehr
  if (p?.voll) {
    merkeOff(p);
    return mengeAuf(p, mz);
  }
  V.ess = {
    n: p?.n || '',
    marke: p?.marke || '',
    code,
    p: { ...(p?.p || {}) },
    einheit: p?.einheit || 'g',
    pg: p?.pg,
    info: p?.n
      ? 'Für dieses Produkt fehlen Nährwerte. Ergänze sie von der Packung.'
      : 'Dieses Produkt ist noch nicht in der Datenbank. Trag die Werte einmal von der Packung ein.',
  };
  V.essmz = mz;
  V.blatt.pop();
  oeffne('lebensmittel');
}
// Früher gescannte Produkte haben noch keine gesättigten Fettsäuren: beim nächsten Öffnen einmal still nachholen
async function offNachholen(x) {
  const alt = S.off[x.code];
  if (!alt || x.eigen || 'gf' in x.p || !navigator.onLine) return;
  try {
    const p = await offHolen(x.code);
    if (!p?.voll) return merkeOff({ ...alt, p: { ...alt.p, gf: null } });
    p.p = { gf: null, ...p.p };
    merkeOff(p); // null heißt: nachgesehen, gibt es dort nicht
    if (V.menge?.x === x) {
      V.menge.x = NW.inEinheit(p, x.einheit || 'g');
      if (V.blatt.at(-1)?.typ === 'menge') blatt();
    }
  } catch (e) {
    console.warn(e);
  }
}
function merkeOff(p) {
  S.off[p.code] = p;
  const k = Object.keys(S.off);
  if (k.length > 600) delete S.off[k[0]];
  sichere('off');
}
let kameraAus = null;
export function kameraStopp() {
  kameraAus?.();
  kameraAus = null;
}
// Kamera und Lesemodul schon vorbereiten, während man noch auf der Essensseite ist. Die Kamera selbst geht erst beim Tippen an.
let scanBereit = false;
function scanVorab() {
  if (scanBereit) return;
  scanBereit = true;
  const los = () =>
    import('./scanner.js')
      .then(m => m.vorbereiten())
      .catch(() => {
        scanBereit = false;
      });
  window.requestIdleCallback ? requestIdleCallback(los, { timeout: 2500 }) : setTimeout(los, 600);
}
// o: eigene Texte und eigenes Ziel, wenn nicht der Barcode vom Essen, sondern der QR-Code eines Freundes gesucht wird
function kameraFehler(e, p, o) {
  console.warn(e);
  const x = $('#kamerainfo');
  if (V.blatt.at(-1) !== p || !x) return;
  $('.kamera')?.classList.add('zu');
  x.textContent =
    e.name === 'NotAllowedError'
      ? `Die Kamera ist nicht erlaubt. ${
          !G.ANDROID
            ? 'Schließe die App ganz, öffne sie neu und tippe bei der Frage auf Erlauben.'
            : G.INSTALLIERT
              ? 'Halte das App-Symbol gedrückt, tippe auf App-Info, dann auf Berechtigungen, und erlaube die Kamera.'
              : 'Tippe auf das Zeichen links neben der Adresse, dann auf Berechtigungen, und erlaube die Kamera.'
        } ${o.ohne || 'Bis dahin geht „Foto nehmen“ oder die Nummer.'}`
      : o.zu || 'Die Kamera lässt sich hier nicht öffnen. Nimm ein Foto vom Barcode oder tippe die Nummer ein.';
}
export async function kameraStart(p, o = {}) {
  kameraStopp();
  const v = $('.kamera video'),
    info = t => {
      const e = $('#kamerainfo');
      if (e) e.textContent = t;
    };
  try {
    const { starte: an } = await import('./scanner.js');
    const stopp = await an(v, {
      qr: !!o.qr,
      passt: o.passt,
      da: () => {
        $('.kamera')?.classList.add('an');
        info(o.hilfe || 'Halte den Barcode etwa eine Handlänge vor die Kamera.');
      },
      fehler: e => {
        kameraAus = null;
        kameraFehler(e, p, o);
      },
      gefunden: c => {
        kameraAus = null;
        (o.gefunden || gescannt)(c);
      },
      zeitUm: () => {
        kameraAus = null;
        const e = $('#kamerainfo');
        if (e)
          e.innerHTML =
            'Die Kamera ist aus, um Akku zu sparen. <button data-a="kamera" style="text-decoration:underline;min-height:44px">Weiter scannen</button>';
      },
      licht: f => {
        const b = $('#licht');
        if (b) {
          b.hidden = false;
          b.onclick = async () => b.setAttribute('aria-pressed', await f());
        }
      },
    });
    if (V.blatt.at(-1) !== p) stopp();
    else kameraAus = stopp;
  } catch (e) {
    kameraFehler(e, p, o);
  }
}
function mengeAuf(x, mz, start) {
  const m = S.merk[schluessel(x)];
  x = { ...x, p: werteVon({ p: x.p, q: quelle(x), ref: x.c || x.code || x.id }) };
  // Getränke gehen in der Einheit auf, die zuletzt gewählt wurde
  if (!start && S.einst.trink && NW.trinkbar(x)) x = NW.inEinheit(x, S.einst.trink);
  const zuvor = m?.g && NW.trinkbar(x) ? NW.mengeIn(m.g, m, x.einheit || 'g') : m?.g;
  V.menge = {
    x,
    g: String(start || zuvor || x.pg || 100).replace('.', ','),
    neu: true,
    mz: mz || mzJetzt(),
    d: V.etag,
    rez: V.blatt.some(b => b.typ === 'rezept'),
  };
  while (V.blatt.length && V.blatt.at(-1).typ !== 'suche') V.blatt.pop();
  oeffne('menge');
  offNachholen(x);
}
export function eintragen(d, mz, l) {
  const t = S.f.get(d) || [];
  for (const x of l) t.push({ id: neuId(), t: Date.now(), mz, ...x });
  S.f.set(d, t);
  V.auf[`mz-${d}-${mz}`] = true;
  return sichereF(d);
}
export const alsEintrag = (x, g) => ({
  n: x.n,
  marke: x.marke || '',
  q: quelle(x),
  ref: x.c || x.code || x.id || '',
  eh: x.einheit || 'g',
  ...(x.tr ? { tr: 1 } : {}),
  g,
  pg: x.pg || null,
  p: NW.fuerEintrag(x.p),
});
export const essenTag = () => (V.tab === 'essen' ? V.etag : iso());
// Zutat aus der Lebensmittelliste suchen, aber nur nehmen, wenn die Kalorien dazu passen
export function tabellenWert(z) {
  const k = L.suche([...L.index(HAEUFIG.map(h => ({ ...h, p: BLS.get(h.c).p, bonus: 3 }))), ...suchIndex()], z.n, 6);
  return k.find(x => !z.p || Math.abs(x.p.kcal - z.p.kcal) <= Math.max(25, z.p.kcal * 0.3)) || (z.p ? null : k[0]) || null;
}

/* ==================== Aktionen ==================== */
Object.assign(A, {
  /* Essen */
  suchen: ({ w }) => {
    if (V.blatt.at(-1)?.typ === 'mzmenue') V.blatt.pop();
    if (V.tab !== 'essen') V.etag = iso();
    oeffne('suche', { mz: w || mzJetzt() });
    $('[data-i=esuche]').focus();
  },
  scannen: ({ w }) => {
    if (V.tab !== 'essen') V.etag = iso();
    oeffne('scanner', { mz: w || V.blatt.at(-1)?.mz || mzJetzt() });
  },
  kamera: () => blatt(true),
  waehlen: ({ l, n }) => {
    const x = V.listen[l][n];
    if (l === 'online' && !x.eigen) merkeOff(x);
    mengeAuf(x, V.blatt.at(-1)?.mz);
  },
  online: async () => {
    const p = V.blatt.at(-1),
      q = p.q.trim();
    p.laedt = true;
    p.online = [];
    p.onlineInfo = '';
    $('#treffer').innerHTML = trefferListe(p);
    try {
      const r = await hole(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de&page_size=60&fields=${OFF_FELDER}`);
      if (p.q.trim() !== q) {
        p.laedt = false;
        return V.blatt.at(-1) === p && ($('#treffer').innerHTML = trefferListe(p));
      }
      const da2 = new Set();
      p.online = (r?.hits || [])
        .map(h => L.offProdukt(h))
        .filter(x => x?.voll && !da2.has(x.code) && da2.add(x.code))
        .map(x => S.eigen.find(y => y.code && y.code === x.code) || x);
      p.onlineInfo = p.online.length ? '' : 'Dazu gibt es online keine Produkte mit vollständigen Nährwerten.';
    } catch (e) {
      console.warn(e);
      p.onlineInfo = navigator.onLine
        ? 'Die Online-Suche antwortet gerade nicht. Versuch es gleich noch einmal.'
        : 'Kein Internet. Die Liste oben funktioniert trotzdem.';
    }
    p.laedt = false;
    if (V.blatt.at(-1) === p && p.q.trim() === q) $('#treffer').innerHTML = trefferListe(p);
  },
  eigenes: () => {
    const p = V.blatt.at(-1);
    V.ess = { n: p.q || '', marke: '', p: {}, einheit: 'g' };
    V.essmz = p.mz;
    oeffne('lebensmittel');
  },
  'ess-eh': ({ w }) => {
    V.ess.einheit = w;
    blatt();
  },
  korrigieren: () => {
    const { x, mz, id, d, g } = V.menge;
    V.ess = {
      ...x,
      menge: g,
      eintrag: id && { id, d, g },
      id: x.eigen ? x.id : undefined,
      p: { ...x.p },
      info: x.code && !x.eigen ? 'Deine Werte gelten nur auf diesem Handy.' : '',
    };
    V.essmz = mz;
    V.blatt.pop();
    oeffne('lebensmittel');
  },
  'ess-ok': () => {
    const x = V.ess,
      p = {};
    x.n = (x.n || '').trim();
    if (!x.n) return toast('Gib dem Lebensmittel einen Namen.');
    for (const k of ['kcal', 'e', 'k', 'f']) {
      const v = x.p[k];
      if (!(v >= 0 && v <= (k === 'kcal' ? 930 : 100)))
        return toast(
          `Prüf die Angabe für ${{ kcal: 'Kalorien', e: 'Eiweiß', k: 'Kohlenhydrate', f: 'Fett' }[k]}. Gemeint sind Werte je 100 ${x.einheit}.`
        );
      p[k] = v;
    }
    const mehr = NW.pruefe(x.p, x.einheit || 'g');
    if (mehr.fehler) return toast(mehr.fehler);
    Object.assign(p, mehr.p);
    const neu = {
      eigen: true,
      id: x.id || neuId(),
      n: x.n,
      marke: (x.marke || '').trim(),
      code: x.code || '',
      p,
      einheit: x.einheit || 'g',
      ...(x.tr ? { tr: 1 } : {}),
      pg: x.pg > 0 ? x.pg : null,
      voll: true,
    };
    S.eigen = [...S.eigen.filter(y => y.id !== neu.id && !(neu.code && y.code === neu.code)), neu];
    sichere('eigen');
    // Die alten Werte dürfen unter „Zuletzt“ und in der Suche nicht weiterleben
    const m = S.merk[`e${neu.id}`] || S.merk[`o${neu.code}`];
    delete S.merk[`o${neu.code}`];
    if (m) S.merk[`e${neu.id}`] = { ...neu, g: NW.trinkbar(m) ? NW.mengeIn(m.g, m, neu.einheit) : m.g, t: m.t };
    sichere('merk');
    if (S.off[neu.code]) {
      delete S.off[neu.code];
      sichere('off');
    }
    V.blatt.pop();
    mengeAuf(neu, V.essmz, x.eintrag?.g || x.menge);
    if (x.eintrag) {
      Object.assign(V.menge, x.eintrag, { werte: true });
      blatt();
    }
  },
  gramm: ({ w }) => {
    V.menge.g = String(w).replace('.', ',');
    V.menge.neu = true;
    mengeNeu();
  },
  ziffer: ({ w }) => {
    const m = V.menge;
    if (w === 'x') m.g = m.neu ? '' : m.g.slice(0, -1);
    else if (w === ',') m.g = m.neu ? '0,' : m.g.includes(',') ? m.g : `${m.g || '0'},`;
    else {
      const g = m.neu ? w : m.g === '0' ? w : m.g + w;
      if (/^\d{0,4}(,\d?)?$/.test(g)) m.g = g;
    }
    m.neu = false;
    mengeNeu();
  },
  mmz: ({ w }) => {
    V.menge.mz = w;
    blatt();
  },
  // Getränke wiegen oder abmessen: Die Menge im Glas bleibt gleich, nur die Einheit wechselt. Hin und zurück rechnet immer vom Anfang aus, damit nichts wegrundet.
  'trink-eh': ({ w }) => {
    const m = V.menge,
      x = m.x,
      von = x.einheit || 'g';
    if (w === von) return;
    const g = zahl(m.g.replace(/,$/, '')),
      vor = m.vor?.x.einheit === w && m.vor.nach === m.g ? m.vor : null,
      neu = vor ? vor.x : NW.inEinheit(x, w),
      menge = vor ? vor.g : g > 0 ? String(NW.mengeIn(g, x, w)) : m.g;
    m.vor = { x: { ...x, einheit: von }, g: m.g, nach: menge };
    m.x = neu;
    m.g = menge;
    m.neu = true;
    S.einst.trink = w;
    sichere('einst');
    blatt();
  },
  'menge-ok': async () => {
    const m = V.menge,
      g = m.roh?.[0] === m.g && !m.vor ? m.roh[1] : zahl(m.g.replace(/,$/, ''));
    if (!(g > 0)) return toast(`Trag die Menge in ${m.x.einheit === 'ml' ? 'Millilitern' : 'Gramm'} ein.`);
    if (m.rez) return rezDazu(alsEintrag(m.x, g));
    if (m.id) {
      const e = S.f.get(m.d)?.find(x => x.id === m.id);
      if (!e) {
        alleZu();
        return toast('Diesen Eintrag gibt es nicht mehr.');
      }
      const alsNeu = alsEintrag(m.x, g);
      if (m.werte) Object.assign(e, alsNeu);
      else if (m.vor) Object.assign(e, { eh: alsNeu.eh, tr: 1, pg: alsNeu.pg, p: alsNeu.p });
      e.g = g;
      e.mz = m.mz;
      V.auf[`mz-${m.d}-${m.mz}`] = true;
      await sichereF(m.d);
      alleZu();
      zeichne();
      return toast('Eintrag geändert');
    }
    await eintragen(m.d, m.mz, [alsEintrag(m.x, g)]);
    const { bonus, id: _, ...x } = m.x;
    S.merk[schluessel(m.x)] = { ...(m.x.eigen ? m.x : x), g, t: Date.now() };
    const k = Object.entries(S.merk);
    if (k.length > 80) {
      k.sort((a, b) => a[1].t - b[1].t);
      delete S.merk[k[0][0]];
    }
    sichere('merk');
    alleZu();
    if (V.tab !== 'heute') V.tab = 'essen';
    zeichne();
    toast(`${m.x.n} eingetragen`);
  },
});
function mengeNeu() {
  $('#mg').textContent = V.menge.g || '0';
  $('#mw').innerHTML = mengenWerte();
  $('.anzeige').classList.toggle('neu', V.menge.neu);
}

let sucheUhr;

Object.assign(I, {
  wsuche: v => {
    const p = V.blatt.at(-1);
    p.q = v;
    $('#wliste').innerHTML = waehleListe(p);
    figurBilder();
  },
  esuche: v => {
    const p = V.blatt.at(-1);
    p.q = v;
    p.online = [];
    p.onlineInfo = '';
    clearTimeout(sucheUhr);
    sucheUhr = setTimeout(() => {
      if (V.blatt.at(-1) === p) $('#treffer').innerHTML = trefferListe(p);
    }, 130);
  },
  ess: (v, { k }) => {
    if (k === 'n' || k === 'marke') V.ess[k] = v;
    else if (k === 'pg') V.ess.pg = L.zahlGross(v);
    else V.ess.p[k] = v.trim() ? zahl(v) : undefined;
  },
  code: v => {
    V.blatt.at(-1).code = v;
  },
});

Object.assign(W, {
  codefoto: async el => {
    const f = el.files[0];
    el.value = '';
    if (!f) return;
    const hier = V.blatt.at(-1);
    $('#kamerainfo').textContent = 'Das Foto wird gelesen …';
    try {
      const { ausFoto } = await import('./scanner.js'),
        c = await ausFoto(f);
      if (V.blatt.at(-1) !== hier) return; // inzwischen geschlossen
      if (c) gescannt(c);
      else $('#kamerainfo').textContent = 'Auf dem Foto ist kein Barcode zu erkennen. Geh näher heran oder tippe die Nummer ein.';
    } catch (e) {
      console.warn(e);
      if (V.blatt.at(-1) === hier) $('#kamerainfo').textContent = 'Das Foto ließ sich nicht lesen. Tippe die Nummer ein.';
    }
  },
});

/* ==================== Rezepte, Rest des Tages, eigene Zeiten ==================== */
export const mzTeile = mz => (S.f.get(V.etag) || []).filter(x => x.mz === mz).map(({ id, t, mz: _, ...x }) => x);
export const jeText = s => (ohneKcal() ? `${fmt(s.e)} g Eiweiß` : `${fmt(s.kcal)} kcal, ${fmt(s.e)} g Eiweiß`);
const mahlZeile = m => {
  const n = MA.porVon(m),
    s = MA.summeVon(MA.anteil(m));
  return `<li class="r"><button class="t" data-a="mahl-dazu" data-id="${m.id}">${esc(m.n)}<span>${n > 1 ? `Für ${n} Portionen: ` : ''}${esc(
    m.t
      .map(x => x.n)
      .join(', ')
      .slice(0, 70)
  )}</span></button>${
    ohneKcal() ? '' : `<span class="w">${fmt(s.kcal)}<small>kcal${n > 1 ? ' je Portion' : ''}</small></span>`
  }<button class="rund" data-a="rez-auf" data-id="${m.id}" aria-label="${esc(m.n)} ändern oder löschen">${sym('punkte')}</button></li>`;
};
// „Zuletzt“ und „Häufig“ zeigen erst nur den Anfang. L1 in trefferListe kennt immer alle, darum stimmen die Nummern.
const kurzListe = (p, k, t, n) => {
  const l = V.listen[k],
    alle = p.mehr?.[k] || l.length <= n + 1;
  return l.length
    ? `<h3 style="margin:18px 0 6px">${t}</h3><ul class="liste" id="l-${k}">${(alle ? l : l.slice(0, n))
        .map((x, i) => essenZeile(x, i, k))
        .join('')}</ul>${
        alle
          ? ''
          : `<button class="knopf leer kl" style="margin-top:6px" data-a="mehr-zeigen" data-k="${k}" data-n="${n}" aria-label="${t}: mehr zeigen">Mehr zeigen</button>`
      }`
    : '';
};
export const porText = (t, por) => `1 Portion: ${jeText(MA.summeVon(MA.anteil({ t, por })))}`;
export const porWahl = (por, t, hilfe) =>
  `<div><div class="zeile porz"><span>Für wie viele Portionen ist das?</span><div class="steller"><button data-a="por" data-r="-1" aria-label="Eine Portion weniger">${sym('minus')}</button><b id="porn" aria-live="polite">${por}</b><button data-a="por" data-r="1" aria-label="Eine Portion mehr">${sym('plus')}</button></div></div><p class="leise klein"><b id="porinfo">${porText(t, por)}</b><br>${hilfe}</p></div>`;
function rezDazu(x) {
  V.rez.t.push(x);
  V.rez.neu = true;
  while (V.blatt.length && V.blatt.at(-1).typ !== 'rezept') V.blatt.pop();
  blatt(true);
}

// Für zeichnen.js, siehe H in zustand.js
Object.assign(H, { scanVorab, kameraStopp });
