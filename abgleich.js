// Freunde von selbst aktualisieren: wann der eigene Stand gesendet und wann die der Freunde geholt werden. Verschlüsselt wird in postfach.js.
import * as DB from './speicher.js';
import * as FR from './freunde.js';
import { SERVER, PLAETZE, neuesFach, neuerBrief, briefkasten, verschliesse, oeffneBrief, marke, lege, leere, hole } from './postfach.js';
import { iso, S, V } from './zustand.js';
import { alleW, UM, sichere, toast } from './daten.js';
import { serien } from './tageswerte.js';
import { zeichne, blatt, oeffne } from './zeichnen.js';

export const ich = () => S.freunde.ich;
export const freund = id => S.freunde.l.find(f => f.id === id);
export const speichern = neu => {
  S.freunde = neu;
  return sichere('freunde');
};
export const jetztStand = (p = ich()) =>
  FR.stand(SERVER ? p : { ...p, auto: false }, { ws: alleW(), soll: S.soll, serie: serien(iso()).training, map: UM, kg: S.kg });

// Alles nacheinander, damit ein Löschen nie ein späteres Speichern überholt. Geht etwas schief, kommt es beim nächsten Mal dran. Die App läuft immer weiter.
const RUHE = 3e5,
  versucht = new Map();
export const stumm = new Set();
export let stoerung = false;
let bald = 0,
  sperre = 0,
  fuhre = Promise.resolve();
const darf = () => SERVER && !V.not && !V.nur && navigator.onLine !== false;
export function melden(sofort) {
  if (!SERVER) return;
  clearTimeout(bald);
  if (sofort) {
    fuhre = fuhre.then(senden);
    return fuhre;
  }
  bald = setTimeout(() => melden(true), 2500);
}
async function senden() {
  if (!darf() || Date.now() < sperre) return;
  try {
    for (const w of S.freunde.weg || []) {
      if (w.fach !== ich()?.fach || !ich().auto) await leere(w);
      await speichern({ ...S.freunde, weg: S.freunde.weg?.filter(x => x.fach !== w.fach) });
    }
    if (!ich()?.auto || !ich().fach) return;
    if (!ich().brief) {
      const brief = await neuerBrief();
      if (!ich()?.auto) return;
      await speichern({ ...S.freunde, ich: { ...ich(), brief } });
    }
    const p = ich(),
      dazu = {
        pub: p.brief.pub,
        marken: await Promise.all(S.freunde.l.filter(f => f.biz && f.key).map(f => marke(f.key, f.biz))),
      },
      s = jetztStand(),
      foto = p.fotoan ? p.foto : '',
      h = FR.inhalt(s, foto, dazu);
    if (h !== S.freunde.gesendet) {
      await lege(FR.paeckchen(s, foto, dazu), p);
      if (ich()?.auto && ich().fach === p.fach) await speichern({ ...S.freunde, gesendet: h });
    }
    for (const f of S.freunde.l.filter(f => f.melde && f.fach)) await einwerfen(f);
  } catch (e) {
    console.warn('Stand nicht gesendet', e);
    sperre = Date.now() + RUHE;
    clearTimeout(bald);
    bald = setTimeout(() => melden(true), RUHE + 1e3);
  }
}
// Legt dem Freund den eigenen Code in den Briefkasten, damit er nicht zurückscannen muss. Klappt es nicht, bleibt „melde“ stehen und es kommt beim nächsten Mal dran.
// Ein unlesbares Päckchen (OperationError) ist kein Serverfehler. Im Briefkasten wird es überschrieben.
const unlesbar = e => e.name === 'OperationError',
  gefragt = new Map();
async function einwerfen(f) {
  let pub = f.pub;
  if (!pub) {
    // Den Schlüssel für den Brief gibt es erst, wenn der Freund die neue Version hat
    if (Date.now() - (gefragt.get(f.fach) || 0) < RUHE) return;
    gefragt.set(f.fach, Date.now());
    const p = await hole(f).catch(e => {
      if (!unlesbar(e)) throw e;
    });
    pub = p && FR.auspacken(p, f)?.pub;
    if (!pub) return;
  }
  const start = Math.floor(Math.random() * PLAETZE);
  for (let i = 0; i < PLAETZE; i++) {
    const k = await briefkasten(f.key, (start + i) % PLAETZE),
      voll = await hole(k).catch(e => {
        if (!unlesbar(e)) throw e;
      });
    if (voll) continue;
    if (!ich()?.auto || !freund(f.id)?.melde) return;
    await lege(await verschliesse(FR.link(jetztStand()), pub), k);
    await speichern({ ...S.freunde, l: S.freunde.l.map(x => (x.id === f.id ? { ...x, melde: undefined } : x)) });
    return;
  }
}
// Sieht in den eigenen Briefkästen nach. Solange der eigene Code offen ist, alle 15 Sekunden, sonst höchstens alle fünf Minuten.
let geleert = 0;
async function briefeHolen() {
  const p = ich(),
    eilig = V.blatt.at(-1)?.typ === 'fcode';
  if (!p?.auto || !p.brief || Math.abs(Date.now() - geleert) < (eilig ? 14e3 : RUHE)) return;
  geleert = Date.now();
  const neue = [];
  for (let i = 0; i < PLAETZE; i++)
    try {
      const k = await briefkasten(p.key, i);
      let s = null;
      try {
        const b = await hole(k);
        if (!b) continue;
        s = FR.lies(await oeffneBrief(b, p.brief)).stand;
      } catch (e) {
        if (/^Server/.test(e.message) || e.name === 'TypeError' || e.name === 'AbortError') throw e;
      }
      const da = s && freund(s.id),
        egal = !s?.fach || s.id === ich()?.id || S.freunde.zu?.includes(s.fach);
      if (!egal && da && da.fach !== s.fach) {
        // Bei jemandem, den man schon kennt, ist der Code auf einmal ein anderer. Das könnte auch ein Fremder sein, darum entscheidet man selbst.
        if (V.blatt.length) continue;
        oeffne('fvor', { stand: s, lage: 'neuer', brief: true });
      } else if (!egal && !da && S.freunde.l.length < FR.HOECHSTENS) {
        if (!(await speichern(FR.annehmen(S.freunde, s)))) return;
        neue.push(s);
      }
      await leere(k);
    } catch (e) {
      console.warn('Brief nicht geholt', e);
    }
  if (!neue.length) return;
  if (V.tab === 'freunde') zeichne();
  toast(`${namen(neue)} ${neue.length > 1 ? 'sind' : 'ist'} dabei. Ihr seht euch jetzt gegenseitig.`, () => {
    speichern(FR.abweisen({ ...S.freunde, l: S.freunde.l.filter(f => !neue.some(s => s.id === f.id)) }, neue));
    zeichne();
  });
}
const namen = l => new Intl.ListFormat('de').format(l.map(f => f.name));

/* ---------- Bizeps ---------- */
// Einer pro Training. Gezählt wird mit der Zahl aller Trainings, die steht in jedem Stand. Nach dem nächsten Training ist der Knopf wieder frei.
export const bizGeht = f => SERVER && !!f.fach && f.gesamt > 0;
export const bizAn = f => !!f.biz && f.biz === f.gesamt;
export const bizepsGeben = f =>
  speichern({ ...S.freunde, l: S.freunde.l.map(x => (x.id === f.id ? { ...x, biz: bizAn(x) ? undefined : x.gesamt } : x)) });
// Wer hat mein letztes Training gefeiert?
export const bizVon = n => FR.sortiert(S.freunde.l.filter(f => n && f.bizvon === n));
// Ein paar Trainings zurück, falls der Freund das neueste noch nicht gesehen hat
async function gefeiert(marken, n) {
  for (let i = n; i > 0 && i > n - 5; i--) if (marken.includes(await marke(ich().key, i))) return i;
}

// Nur solange „Freunde“ offen ist, und jeden Freund höchstens alle fünf Minuten
export async function holen() {
  if (!darf() || V.tab !== 'freunde' || document.hidden || (V.training && S.aktiv)) return;
  await briefeHolen();
  const jetzt = Date.now(),
    frei = t => !t || Math.abs(jetzt - t) >= RUHE;
  const l = S.freunde.l.filter(f => f.fach && frei(f.geholt) && frei(versucht.get(f.fach)));
  if (!l.length) return;
  l.forEach(f => versucht.set(f.fach, jetzt));
  const da = new Map(),
    meine = ich()?.key ? jetztStand().gesamt : 0;
  let fehler = 0;
  for (let i = 0; i < l.length; i += 6)
    await Promise.all(
      l.slice(i, i + 6).map(async f => {
        try {
          const p = await hole(f);
          stumm[p ? 'delete' : 'add'](f.fach);
          const x = p && FR.auspacken(p, f);
          if (x?.marken.length && meine) x.bizvon = await gefeiert(x.marken, meine);
          da.set(f.fach, x);
        } catch (e) {
          fehler++;
          console.warn('Stand nicht geholt', e);
        }
      })
    );
  const vorher = stoerung;
  stoerung = fehler === l.length;
  const feiern = S.freunde.l.filter(f => da.get(f.fach)?.bizvon > (f.bizvon || 0));
  // Inzwischen kann sich die Liste geändert haben, darum erst jetzt eintragen
  if (da.size)
    await speichern({
      ...S.freunde,
      l: S.freunde.l.map(f => {
        if (!da.has(f.fach)) return f;
        const n = { ...f, geholt: jetzt },
          x = da.get(f.fach);
        return x ? FR.ausFach(n, x) : n;
      }),
    });
  if ((da.size || vorher !== stoerung) && V.tab === 'freunde' && ich()) {
    zeichne();
    if (V.blatt.at(-1)?.typ === 'freund') blatt();
  }
  if (feiern.length) toast(`💪 ${namen(feiern)} ${feiern.length > 1 ? 'feiern' : 'feiert'} dein Training`);
}
if (SERVER) {
  addEventListener('online', () => {
    sperre = 0;
    versucht.clear();
    melden(true);
    holen();
  });
  setInterval(holen, 15e3); // Was noch nicht dran ist, wird übersprungen
  document.addEventListener('visibilitychange', () => {
    melden(true);
    holen();
  });
}
// Alles, was von mir auf dem Server liegen kann: das Fach und die Briefkästen
export const meineFaecher = async p => [
  { geheim: p.geheim, fach: p.fach },
  ...(await Promise.all(Array.from({ length: PLAETZE }, (_, i) => briefkasten(p.key, i)))).map(({ geheim, fach }) => ({ geheim, fach })),
];
// Speichert das Profil. Mit „Automatisch teilen“ gehört ein Fach dazu, ohne wird es geleert. Fach und Schlüssel bleiben, damit es nach dem Einschalten ohne neuen Code weitergeht.
export async function profil(p) {
  const vor = ich(),
    n = { ...p };
  if (n.auto && !n.geheim) Object.assign(n, await neuesFach());
  n.brief = vor?.fach === n.fach ? vor?.brief : undefined; // Der Entwurf kann älter sein
  const alte = n.fach ? await meineFaecher(n) : [],
    mein = x => alte.some(a => a.fach === x.fach);
  let weg = S.freunde.weg || [];
  if (n.auto) weg = weg.filter(x => !mein(x));
  else if (vor?.auto && vor.fach) weg = [...weg.filter(x => !mein(x)), ...(await meineFaecher(vor))];
  const alt = S.freunde;
  if (!(await speichern({ ...alt, ich: n, weg, gesendet: vor?.auto === n.auto ? alt.gesendet : undefined }))) {
    S.freunde = alt;
    return false;
  }
  sperre = 0;
  melden(true);
  return true;
}
// „Alle Freunde trennen“: neues Fach mit neuem Schlüssel, das alte wird geleert
export async function neuesFachNehmen() {
  const p = ich(),
    neu = { ...p, ...(await neuesFach()), brief: undefined },
    alte = await meineFaecher(p);
  if (!(await speichern({ ...S.freunde, ich: neu, weg: [...(S.freunde.weg || []), ...alte], gesendet: undefined }))) return null;
  sperre = 0;
  melden(true);
  return neu;
}
// Vor „Alle Daten löschen“: Danach ist das Geheimnis weg, und das Fach ließe sich nicht mehr leeren. Ergebnis: Ist auf dem Server alles weg?
export async function abmelden() {
  const l = [...(S.freunde.weg || []), ...(ich()?.auto && ich().fach ? await meineFaecher(ich()) : [])];
  if (!SERVER || !l.length) return true;
  clearTimeout(bald);
  const vor = S.freunde;
  S.freunde = FR.leer(); // Ab jetzt sendet nichts mehr
  try {
    return await Promise.race([
      fuhre.then(() => Promise.all(l.map(leere))).then(() => true),
      new Promise(ok => setTimeout(ok, 5000, false)),
    ]);
  } catch {
    return false;
  } finally {
    S.freunde = vor;
    clearTimeout(bald);
  }
}

// Jedes Speichern kann für Freunde etwas ändern, zum Beispiel ein neues Training
DB.beiSchreiben(() => melden());
