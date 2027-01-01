// Freunde: was geteilt wird, der Code dafür und die Prüfung von allem, was von außen kommt. Hier wird nur gerechnet, nichts gezeichnet und nichts gespeichert.
// Nie dabei: Körpergewicht, Essen, Krankheit, Muskelkater, Befinden, Notizen. Darum steht neben einer Woche auch nur der Plan, ohne Hinweis auf eine Pause.
import * as L from './logik.js';
import { sollAm } from './aktiv.js';

export const ADRESSE = 'https://eli4n55.github.io/training/',
  NAMELANG = 20,
  HOECHSTENS = 100,
  WOCHEN = 5;
const VERSION = 1,
  TEXTLANG = 30,
  TAG0 = '2020-01-01',
  MINUTE = 6e4;
// Höchstwerte. Alles darüber ist Unsinn oder Absicht und wird gekappt.
const MAX = { geschafft: 21, geplant: 14, serie: 9999, gesamt: 99999, min: 1440, saetze: 300, kg: 300000, satzkg: 1000, w: 3600 };
// Wie das Gewicht gemeint ist, siehe ARTEN in uebungen.js. Im Code steht nur der Platz in dieser Liste, darum kommt Neues immer hinten dran.
const ARTEN = ['ges', 'zeit', 'cardio', 'zusatz', 'seite', 'hantel', 'stange', 'sz', 'hilfe'];

// Nur die Nummer steht im Code. Darum kommt Neues immer hinten dran, 0 heißt Anfangsbuchstabe.
export const EMOJIS = ['', '💪', '🔥', '⚡', '🚀', '🏆', '🦁', '🐺', '🦊', '🐻', '🦍', '🦈', '🐢', '🌟'],
  FARBEN = ['#0a84ff', '#12a5ad', '#30a14e', '#ff8a1f', '#e5392f', '#e8438a', '#8f55e8', '#8e8e93'];
export const BILDMAX = 10500; // Bytes für das Profilbild, damit das Päckchen ins Fach passt

export const leer = () => ({ ich: null, l: [] }),
  neueId = () => hex(crypto.getRandomValues(new Uint8Array(8)));
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
// Steuerzeichen, Zeichen für die Schreibrichtung und gestapelte Akzente raus, dann kürzen
const text = (t, n) =>
  typeof t !== 'string'
    ? ''
    : [
        ...t
          .slice(0, 400)
          .normalize('NFC')
          .replace(/[\p{C}\p{Z}\s]+/gu, ' ')
          .replace(/(\p{M}{2})\p{M}+/gu, '$1')
          .trim(),
      ]
        .slice(0, n)
        .join('')
        .trim();
export const nameSauber = t => text(t, NAMELANG);
const hexOk = (t, n) => typeof t === 'string' && t.length === n && /^[0-9a-f]+$/.test(t),
  pubOk = t => hexOk(t, 130) && t.startsWith('04'),
  ausListe = (i, l) => (Number.isInteger(i) && i > 0 && i < l.length ? i : 0);
const ganz = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.round(x))) : 0);
const tagOk = d => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && L.iso(L.vonIso(d)) === d;

/* ---------- Der eigene Stand ---------- */
// ws: alle Trainings, serie: die Flamme, map: Übungen, kg: Körpergewichte. Das Körpergewicht hilft nur beim Vergleichen der Sätze und geht nicht mit.
export function stand(ich, { ws, soll, serie, map, kg = [], jetzt = Date.now() }) {
  const h = L.iso(new Date(jetzt)),
    mo = L.montag(h),
    fertig = L.sortiert(ws).filter(w => !w.start0 && w.datum <= h), // Was in der Zukunft liegt, zählt erst dann. Das kommt vor, wenn die Uhr falsch ging.
    erste = fertig[0] && L.montag(fertig[0].datum);
  const wochen = Array.from({ length: WOCHEN }, (_, i) => {
    const a = L.plus(mo, (i - WOCHEN + 1) * 7),
      z = L.plus(a, 6); // Vor dem ersten Training gab es nichts zu schaffen
    return [fertig.filter(w => w.datum >= a && w.datum <= z).length, a === mo || (erste && a >= erste) ? sollAm(soll, a) : 0];
  });
  const s = {
      id: ich.id,
      name: ich.name,
      zeit: Math.floor(jetzt / MINUTE) * MINUTE,
      mo,
      wochen,
      serie,
      gesamt: fertig.length,
      emoji: ich.emoji,
      farbe: ich.farbe,
      letztes: null,
      beste: null,
      ...(ich.auto && ich.fach ? { fach: ich.fach, key: ich.key } : {}),
    },
    w = fertig.at(-1);
  if (ich.letztes && w)
    s.letztes = {
      name: w.name,
      d: w.datum,
      min: w.nach || w.alt ? 0 : Math.max(1, Math.round((w.ende - w.start) / MINUTE)),
      saetze: w.ueb.reduce((a, e) => a + e.saetze.filter(x => x.ok).length, 0),
      kg: L.tonnage(w, map),
    };
  if (ich.beste)
    s.beste = besteSaetze(
      fertig.filter(w => w.datum > L.plus(h, -56) && w.datum <= h),
      map,
      kg
    );
  return pruefe(s, jetzt);
}
// Die drei Übungen, die in den meisten Trainings vorkamen, je mit dem besten Satz. Bei gleich vielen gewinnt die zuletzt gemachte.
function besteSaetze(ws, map, kg) {
  const n = new Map();
  ws.forEach((w, i) => {
    for (const id of new Set(w.ueb.filter(e => e.saetze.some(s => s.ok && s.w > 0)).map(e => e.id)))
      if (map.has(id)) n.set(id, { id, n: (n.get(id)?.n || 0) + 1, i });
  });
  return [...n.values()]
    .sort((a, b) => b.n - a.n || b.i - a.i)
    .slice(0, 3)
    .map(({ id }) => {
      const u = map.get(id),
        p = L.verlauf(ws, u, kg),
        alle = ws.flatMap(w => L.uebIn(w, id)?.saetze || []),
        b = p.reduce((a, x) => (!a || x.v > a.v ? x : a), null),
        s = L.staerkster(u, alle, b?.satz);
      return s && { name: u.name, art: ARTEN.includes(u.art) ? u.art : 'ges', kg: s.kg || 0, w: s.w };
    })
    .filter(Boolean);
}

/* ---------- Prüfen ---------- */
// Gibt einen sauberen Stand zurück oder null. Gilt für Codes, für Sicherungen und für den eigenen Stand.
export function pruefe(x, jetzt = Date.now()) {
  if (!x || typeof x !== 'object' || !/^[0-9a-f]{16}$/.test(x.id)) return null;
  const name = nameSauber(x.name),
    zeit = Number(x.zeit);
  if (!name || !(zeit >= Date.UTC(2020, 0, 1)) || zeit > jetzt + 864e5) return null; // Ein Stand aus der Zukunft würde jeden späteren sperren
  const tag = L.iso(new Date(zeit));
  if (!tagOk(x.mo) || L.wtag(x.mo) || Math.abs(L.abstand(x.mo, tag)) > 8 || !Array.isArray(x.wochen) || x.wochen.length !== WOCHEN)
    return null;
  const gesamt = ganz(x.gesamt, MAX.gesamt),
    s = {
      id: x.id,
      name,
      zeit,
      mo: x.mo,
      wochen: x.wochen.map(w => [ganz(w?.[0], MAX.geschafft), ganz(w?.[1], MAX.geplant)]),
      serie: Math.min(gesamt, ganz(x.serie, MAX.serie)),
      gesamt,
      emoji: ausListe(x.emoji, EMOJIS),
      farbe: ausListe(x.farbe, FARBEN),
      letztes: null,
      beste: null,
    },
    l = x.letztes;
  if (hexOk(x.fach, 32) && hexOk(x.key, 32)) {
    s.fach = x.fach;
    s.key = x.key;
  }
  if (l && typeof l === 'object') {
    if (!tagOk(l.d) || L.abstand(tag, l.d) > 1) return null;
    s.letztes = {
      name: text(l.name, TEXTLANG) || 'Training',
      d: l.d,
      min: ganz(l.min, MAX.min),
      saetze: ganz(l.saetze, MAX.saetze),
      kg: ganz(l.kg, MAX.kg),
    };
  }
  if (Array.isArray(x.beste))
    s.beste = x.beste
      .slice(0, 3)
      .map(b => ({
        name: text(b?.name, TEXTLANG),
        art: ARTEN.includes(b?.art) ? b.art : 'ges',
        kg: ganz((b?.kg || 0) * 100, MAX.satzkg * 100) / 100,
        w: ganz(b?.w, MAX.w),
      }))
      .filter(b => b.name && b.w);
  return s;
}
const fotoOk = f => typeof f === 'string' && f.length < 60000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(f);
// Ein Profilbild: wirklich ein JPEG, klein, und laut Kopfdaten höchstens 400 Punkte breit und hoch. Ein winziges Bild kann sonst riesig aufgehen.
export function bildOk(f) {
  if (!fotoOk(f) || f.length > (BILDMAX * 4) / 3 + 40) return false;
  let b;
  try {
    b = Uint8Array.from(atob(f.slice(23)), c => c.charCodeAt(0));
  } catch {
    return false;
  }
  if (b[0] !== 0xff || b[1] !== 0xd8) return false;
  for (let i = 2; i + 8 < b.length && b[i] === 0xff;) {
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
      const h = (b[i + 5] << 8) | b[i + 6],
        w = (b[i + 7] << 8) | b[i + 8];
      return h > 0 && w > 0 && h <= 400 && w <= 400;
    }
    i += 2 + ((b[i + 2] << 8) | b[i + 3]);
  }
  return false;
}
// Zum Lesen vom eigenen Handy. Geht die Uhr gerade falsch, sähen alle Stände aus wie aus der Zukunft. Dann dürfen die Freunde nicht verschwinden.
export const vomHandy = x => pruefeAlles(x, Date.UTC(2100, 0, 1));
export function pruefeAlles(x, jetzt = Date.now()) {
  const i = x?.ich,
    name = nameSauber(i?.name),
    da = new Set(),
    l = [];
  // auto: undefined heißt, die Frage nach dem automatischen Teilen war noch nicht dran
  const ich =
    name && hexOk(i.id, 16)
      ? {
          id: i.id,
          name,
          letztes: i.letztes !== false,
          beste: i.beste === true,
          emoji: ausListe(i.emoji, EMOJIS),
          farbe: ausListe(i.farbe, FARBEN),
          ...(bildOk(i.foto) ? { foto: i.foto } : {}),
          fotoan: i.fotoan !== false,
          ...(typeof i.auto === 'boolean' ? { auto: i.auto } : {}),
          ...(hexOk(i.geheim, 64) && hexOk(i.fach, 32) && hexOk(i.key, 32) ? { geheim: i.geheim, fach: i.fach, key: i.key } : {}),
          ...(pubOk(i.brief?.pub) && typeof i.brief.priv === 'string' && /^[0-9a-f]{100,400}$/.test(i.brief.priv)
            ? { brief: { pub: i.brief.pub, priv: i.brief.priv } }
            : {}),
        }
      : null;
  // bild: das Profilbild aus dem Fach, bzeit: wie alt es ist, geholt: wann zuletzt nachgesehen wurde, pub: damit verschließt man Briefe an ihn
  // melde: er bekommt noch meinen Code, biz: für sein wievieltes Training er meinen Bizeps hat, bizvon: für mein wievieltes ich seinen habe
  for (const f of Array.isArray(x?.l) ? x.l : []) {
    const s = pruefe(f, jetzt);
    if (s) {
      if (bildOk(f.bild)) s.bild = f.bild;
      if (f.bzeit > 0 && f.bzeit <= jetzt + 864e5) s.bzeit = f.bzeit;
      if (f.geholt > 0 && f.geholt <= jetzt) s.geholt = f.geholt;
      if (pubOk(f.pub)) s.pub = f.pub;
      if (f.melde === true) s.melde = true;
      for (const k of ['biz', 'bizvon']) if (ganz(f[k], MAX.gesamt)) s[k] = ganz(f[k], MAX.gesamt);
    }
    if (s && !da.has(s.id) && s.id !== ich?.id && l.length < HOECHSTENS) {
      da.add(s.id);
      l.push(s);
    }
  }
  return {
    ich,
    l,
    ...(Array.isArray(x?.weg) && x.weg.length
      ? {
          weg: x.weg
            .filter(w => hexOk(w?.geheim, 64) && hexOk(w.fach, 32))
            .slice(0, 90)
            .map(w => ({ geheim: w.geheim, fach: w.fach })),
        }
      : {}),
    ...(Array.isArray(x?.zu) && x.zu.length ? { zu: x.zu.filter(f => hexOk(f, 32)).slice(-50) } : {}),
    ...(typeof x?.gesendet === 'string' ? { gesendet: x.gesendet.slice(0, 64) } : {}),
  };
}
// Sicherung einspielen: Fach und Schlüssel vom Handy gewinnen. Sonst käme mit einer alten Sicherung ein Schlüssel zurück, den man längst getrennt hat.
export function einspielen(datei, hier) {
  const a = hier.ich,
    b = datei.ich,
    selbst = a?.fach && b?.id === a.id,
    { auto, geheim, fach, key, brief } = a || {};
  return pruefeAlles({
    ...datei,
    ich: selbst ? { ...b, auto, geheim, fach, key, brief } : b,
    weg: [...(hier.weg || []), ...(a?.fach && a.auto && !selbst && b?.fach !== a.fach ? [a] : [])],
    zu: [...(datei.zu || []), ...(hier.zu || [])].filter(f => !datei.l.some(x => x.fach === f)),
    gesendet: undefined,
  });
}
// Zusammenführen: Das eigene Profil gewinnt, bei Freunden der neuere Stand
export function dazu(datei, hier) {
  const l = new Map(hier.l.map(f => [f.id, f]));
  for (const f of datei.l) if (!(l.get(f.id)?.zeit >= f.zeit)) l.set(f.id, f);
  return vomHandy({
    ich: hier.ich || datei.ich,
    l: [...l.values()],
    weg: hier.weg,
    zu: hier.zu,
    gesendet: hier.ich ? hier.gesendet : undefined,
  });
}

/* ---------- Der Code: möglichst wenige Bytes, damit der QR-Code grob und gut lesbar bleibt ---------- */
// Aufbau: Version, Schalter, Kennung, Minuten, Montag, Name, fünf Wochen, Flamme, gesamt, Emoji, Farbe, dann je nach Schalter letztes Training, beste Sätze und Fach mit Schlüssel, am Ende drei Prüfbytes
function pruefsumme(b) {
  let h = 0x811c9dc5;
  for (const x of b) h = Math.imul(h ^ x, 0x01000193) >>> 0;
  return [h & 255, (h >>> 8) & 255, (h >>> 16) & 255];
}
const tagNr = d => L.abstand(TAG0, d);
function bytesAus(s) {
  const b = [VERSION, (s.letztes ? 1 : 0) | (s.beste ? 2 : 0) | (s.fach ? 4 : 0)],
    roh = t => {
      for (let i = 0; i < t.length; i += 2) b.push(parseInt(t.slice(i, i + 2), 16));
    },
    zahl = n => {
      while (n > 127) {
        b.push((n % 128) | 128);
        n = Math.floor(n / 128);
      }
      b.push(n);
    },
    wort = t => {
      const x = new TextEncoder().encode(t);
      zahl(x.length);
      b.push(...x);
    };
  roh(s.id);
  zahl(s.zeit / MINUTE);
  zahl(tagNr(s.mo));
  wort(s.name);
  for (const [g, p] of s.wochen) {
    zahl(g);
    zahl(p);
  }
  zahl(s.serie);
  zahl(s.gesamt);
  zahl(s.emoji);
  zahl(s.farbe);
  if (s.letztes) {
    const l = s.letztes;
    wort(l.name);
    zahl(tagNr(l.d));
    zahl(l.min);
    zahl(l.saetze);
    zahl(l.kg);
  }
  if (s.beste) {
    zahl(s.beste.length);
    for (const x of s.beste) {
      wort(x.name);
      zahl(ARTEN.indexOf(x.art));
      zahl(Math.round(x.kg * 100));
      zahl(x.w);
    }
  }
  if (s.fach) {
    roh(s.fach);
    roh(s.key);
  }
  b.push(...pruefsumme(b));
  return b;
}
export const packe = s =>
  btoa(String.fromCharCode(...bytesAus(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export const link = s => `${ADRESSE}#f=${packe(s)}`;
const KAPUTT = { fehler: 'kaputt' };
function packeAus(code, jetzt) {
  if (code.length > 1200) return KAPUTT;
  let b;
  try {
    b = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  } catch {
    return KAPUTT;
  }
  return ausBytes(b, jetzt);
}
function ausBytes(b, jetzt) {
  const n = b.length - 3;
  if (n < 12 || pruefsumme(b.subarray(0, n)).some((x, i) => x !== b[n + i])) return KAPUTT;
  if (b[0] > VERSION) return { fehler: 'neuer' };
  if (b[0] !== VERSION || b[1] > 7) return KAPUTT;
  let i = 2;
  const byte = () => {
      if (i >= n) throw Error('zu kurz');
      return b[i++];
    },
    stueck = l => {
      if (i + l > n) throw Error('zu kurz');
      i += l;
      return b.subarray(i - l, i);
    };
  const zahl = () => {
      let w = 0,
        f = 1;
      for (let k = 0; k < 6; k++) {
        const x = byte();
        w += (x & 127) * f;
        if (x < 128) return w;
        f *= 128;
      }
      throw Error('zu groß');
    },
    wort = () => new TextDecoder('utf-8', { fatal: true }).decode(stueck(Math.min(zahl(), 999))),
    tag = () => L.plus(TAG0, Math.min(zahl(), 29000));
  try {
    const s = {
      id: hex(stueck(8)),
      zeit: zahl() * MINUTE,
      mo: tag(),
      name: wort(),
      wochen: Array.from({ length: WOCHEN }, () => [zahl(), zahl()]),
      serie: zahl(),
      gesamt: zahl(),
      emoji: zahl(),
      farbe: zahl(),
    };
    if (b[1] & 1) s.letztes = { name: wort(), d: tag(), min: zahl(), saetze: zahl(), kg: zahl() };
    if (b[1] & 2) {
      const k = zahl();
      if (k > 3) return KAPUTT;
      s.beste = Array.from({ length: k }, () => ({ name: wort(), art: ARTEN[zahl()], kg: zahl() / 100, w: zahl() }));
    }
    if (b[1] & 4) {
      s.fach = hex(stueck(16));
      s.key = hex(stueck(16));
    }
    if (i !== n) return KAPUTT;
    const ok = pruefe(s, jetzt);
    return ok ? { stand: ok } : KAPUTT;
  } catch {
    return KAPUTT;
  }
}
// Sucht den Code in einer ganzen Nachricht. Ergebnis: { stand } oder { fehler: 'keiner' | 'kaputt' | 'neuer' }
export function lies(t, jetzt = Date.now()) {
  let r = { fehler: 'keiner' };
  for (const [, c] of String(t ?? '')
    .slice(0, 20000)
    .matchAll(/(?:#|%23)f(?:=|%3D)([\w-]*)/gi)) {
    r = packeAus(c, jetzt);
    if (r.stand) return r;
  }
  return r;
}
// Was ist das für ein Stand? ich, neu, neuer, gleich oder alt
export function einordnen(s, { ich, l }) {
  if (s.id === ich?.id) return 'ich';
  const da = l.find(f => f.id === s.id);
  return !da ? 'neu' : s.zeit > da.zeit ? 'neuer' : s.zeit === da.zeit ? (s.fach && s.fach !== da.fach ? 'neuer' : 'gleich') : 'alt'; // Ein neues Fach zählt als neu, sonst käme nach „Alle Freunde trennen“ der neue Schlüssel nicht an
}
// Bild und Fach bleiben, auch wenn der neue Code gerade keines nennt. Ein anderes Fach wird gleich nachgesehen.
export function annehmen(alle, s) {
  const { bild, bzeit, geholt, fach, key, pub, melde, biz, bizvon } = alle.l.find(f => f.id === s.id) || {},
    n = { ...s },
    neu = s.fach && s.fach !== fach;
  if (bild) n.bild ??= bild;
  if (!s.fach && fach) {
    n.fach = fach;
    n.key = key;
  }
  if (biz) n.biz ??= biz;
  if (bizvon) n.bizvon ??= bizvon;
  if (!neu) {
    if (pub) n.pub ??= pub;
    if (melde) n.melde ??= melde;
    if (bzeit) n.bzeit ??= bzeit;
    if (geholt) n.geholt ??= geholt;
  }
  return { ...alle, l: [...alle.l.filter(f => f.id !== s.id), n], ...(alle.zu ? { zu: alle.zu.filter(x => x !== s.fach) } : {}) };
}
// Wen man abgelehnt oder entfernt hat, der trägt sich nicht von selbst wieder ein. Der Server liefert einen alten Brief manchmal noch eine Minute lang aus.
export const abweisen = (alle, l) => ({
  ...alle,
  zu: [...new Set([...(alle.zu || []), ...l.map(f => f.fach).filter(Boolean)])].slice(-50),
});

/* ---------- Das Päckchen für das Fach: Länge vom Stand (zwei Bytes), Stand, danach das Bild und am Ende der Anhang ---------- */
// Anhang: je acht Bytes für jeden Bizeps, der öffentliche Schlüssel für Briefe, die Zahl der Bizeps und die Kennung TRA1. Ältere Versionen der App lesen darüber hinweg.
const ENDE = [0x54, 0x52, 0x41, 0x31],
  PUBLANG = 65,
  bytes = t => (t.match(/../g) || []).map(x => parseInt(x, 16));
function anhang(b) {
  const n = b.length - 5,
    a = n - PUBLANG - b[n] * 8;
  if (a < 0 || ENDE.some((x, i) => b[n + 1 + i] !== x)) return { rest: b, marken: [] };
  const pub = hex(b.subarray(n - PUBLANG, n));
  return {
    rest: b.subarray(0, a),
    marken: Array.from({ length: b[n] }, (_, i) => hex(b.subarray(a + i * 8, a + i * 8 + 8))),
    ...(pubOk(pub) ? { pub } : {}),
  };
}
export function paeckchen(s, foto, { pub, marken }) {
  const { fach, key, ...ohne } = s,
    a = bytesAus(ohne),
    b = foto ? Uint8Array.from(atob(foto.split(',')[1]), c => c.charCodeAt(0)) : [],
    z = [...bytes(marken.join('')), ...bytes(pub), marken.length, ...ENDE],
    p = new Uint8Array(2 + a.length + b.length + z.length);
  p[0] = a.length >> 8;
  p[1] = a.length & 255;
  p.set(a, 2);
  p.set(b, 2 + a.length);
  p.set(z, 2 + a.length + b.length);
  return p;
}
// Auch ein Freund kann Unsinn schicken. Alles wird geprüft wie ein Code, und die Kennung muss passen.
export function auspacken(p, f, jetzt = Date.now()) {
  const n = (p[0] << 8) | p[1],
    { stand: s } = n + 2 > p.length ? {} : ausBytes(p.subarray(2, 2 + n), jetzt);
  if (!s || s.id !== f.id) return null;
  const { rest: b, pub, marken } = anhang(p.subarray(2 + n)),
    bild = b.length && b.length <= BILDMAX ? `data:image/jpeg;base64,${btoa(Array.from(b, x => String.fromCharCode(x)).join(''))}` : null;
  return { stand: s, bild: bildOk(bild) ? bild : null, pub, marken };
}
// Trägt ein, was im Fach lag. Ein älterer Stand ersetzt keinen neueren, den es schon per Code gab. Das Bild kommt nur aus dem Fach.
export const ausFach = (f, { stand: s, bild, pub, bizvon }) =>
  s.zeit < (f.bzeit || 0)
    ? f
    : {
        ...(s.zeit >= f.zeit ? { ...s, geholt: f.geholt, melde: f.melde, biz: f.biz } : f),
        fach: f.fach,
        key: f.key,
        bzeit: s.zeit,
        bild: bild || undefined,
        pub: pub || f.pub,
        bizvon,
      };
// Hat sich für Freunde etwas geändert? Die Uhrzeit allein zählt nicht.
export function inhalt(s, foto, { pub, marken }) {
  const t = JSON.stringify({ ...s, zeit: 0 }) + (foto || '') + pub + marken.join('');
  let a = 0x811c9dc5,
    b = 5381;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = (Math.imul(b, 33) + c) >>> 0;
  }
  return `${a.toString(36)}-${b.toString(36)}`;
}
// Mit Absicht nach dem Alphabet. Freunde sind keine Rangliste.
export const sortiert = l => [...l].sort((a, b) => a.name.localeCompare(b.name, 'de') || (a.id < b.id ? -1 : 1));
