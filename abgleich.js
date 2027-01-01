// Freunde von selbst aktualisieren: wann der eigene Stand gesendet und wann die der Freunde geholt werden. Verschlüsselt wird in postfach.js.
import * as DB from './speicher.js';
import * as FR from './freunde.js';
import { SERVER, neuesFach, lege, leere, hole } from './postfach.js';
import { iso, S, V } from './zustand.js';
import { alleW, UM, sichere } from './daten.js';
import { serien } from './tageswerte.js';
import { zeichne, blatt } from './zeichnen.js';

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
    const p = ich();
    if (!p?.auto || !p.fach) return;
    const s = jetztStand(),
      foto = p.fotoan ? p.foto : '',
      h = FR.inhalt(s, foto);
    if (h === S.freunde.gesendet) return;
    await lege(FR.paeckchen(s, foto), p);
    if (ich()?.auto && ich().fach === p.fach) await speichern({ ...S.freunde, gesendet: h });
  } catch (e) {
    console.warn('Stand nicht gesendet', e);
    sperre = Date.now() + RUHE;
    clearTimeout(bald);
    bald = setTimeout(() => melden(true), RUHE + 1e3);
  }
}
// Nur solange „Freunde“ offen ist, und jeden Freund höchstens alle fünf Minuten
export async function holen() {
  if (!darf() || V.tab !== 'freunde' || document.hidden || (V.training && S.aktiv)) return;
  const jetzt = Date.now(),
    frei = t => !t || Math.abs(jetzt - t) >= RUHE;
  const l = S.freunde.l.filter(f => f.fach && frei(f.geholt) && frei(versucht.get(f.fach)));
  if (!l.length) return;
  l.forEach(f => versucht.set(f.fach, jetzt));
  const da = new Map();
  let fehler = 0;
  for (let i = 0; i < l.length; i += 6)
    await Promise.all(
      l.slice(i, i + 6).map(async f => {
        try {
          const p = await hole(f);
          stumm[p ? 'delete' : 'add'](f.fach);
          da.set(f.fach, p && FR.auspacken(p, f));
        } catch (e) {
          fehler++;
          console.warn('Stand nicht geholt', e);
        }
      })
    );
  const vorher = stoerung;
  stoerung = fehler === l.length;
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
}
if (SERVER) {
  addEventListener('online', () => {
    sperre = 0;
    versucht.clear();
    melden(true);
    holen();
  });
  setInterval(holen, 6e4);
  document.addEventListener('visibilitychange', () => {
    melden(true);
    holen();
  });
}
// Speichert das Profil. Mit „Automatisch teilen“ gehört ein Fach dazu, ohne wird es geleert. Fach und Schlüssel bleiben, damit es nach dem Einschalten ohne neuen Code weitergeht.
export async function profil(p) {
  const vor = ich(),
    n = { ...p };
  if (n.auto && !n.geheim) Object.assign(n, await neuesFach());
  let weg = S.freunde.weg || [];
  const mein = x => x.fach === n.fach;
  if (n.auto) weg = weg.filter(x => !mein(x));
  else if (vor?.auto && vor.fach) weg = [...weg.filter(x => !mein(x)), { geheim: vor.geheim, fach: vor.fach }];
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
    neu = { ...p, ...(await neuesFach()) };
  if (
    !(await speichern({ ...S.freunde, ich: neu, weg: [...(S.freunde.weg || []), { geheim: p.geheim, fach: p.fach }], gesendet: undefined }))
  )
    return null;
  sperre = 0;
  melden(true);
  return neu;
}
// Vor „Alle Daten löschen“: Danach ist das Geheimnis weg, und das Fach ließe sich nicht mehr leeren. Ergebnis: Ist auf dem Server alles weg?
export async function abmelden() {
  const l = [...(S.freunde.weg || []), ...(ich()?.auto && ich().fach ? [ich()] : [])];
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
