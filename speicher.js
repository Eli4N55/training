// Speicher auf dem Gerät (IndexedDB). Hier wird nichts ins Netz geschickt, das macht für „Freunde“ nur postfach.js.
const NAME = 'training', LADEN = 'daten';
let verbindung = null;

function oeffne() {
  return verbindung ||= new Promise((ok, nein) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(LADEN); };
    r.onsuccess = () => {
      const db = r.result;
      db.onclose = () => { verbindung = null; };
      db.onversionchange = () => { db.close(); verbindung = null; };
      ok(db);
    };
    r.onerror = () => { verbindung = null; nein(r.error); };
  });
}
// iOS trennt die Verbindung manchmal im Hintergrund, deshalb ein zweiter Versuch
// Zweites Fenster offen (Rechner, Android): nach jedem Speichern Bescheid geben
const funk = globalThis.BroadcastChannel ? new BroadcastChannel('training-daten') : null; export const beiAenderung = f => { if (funk) funk.onmessage = f; };
// Nach jedem Speichern, zum Beispiel damit Freunde einen neuen Stand bekommen
let horcher = null; export const beiSchreiben = f => { horcher = f; };
let gesperrt = false; export const nurLesen = (an = true) => { gesperrt = an; };
async function tue(modus, f, nochmal = true) {
  if (gesperrt && modus === 'readwrite') return;
  try {
    const db = await oeffne();
    return await new Promise((ok, nein) => {
      const t = db.transaction(LADEN, modus), q = f(t.objectStore(LADEN));
      t.oncomplete = () => { if (modus === 'readwrite') { funk?.postMessage(1); horcher?.(); } ok(Array.isArray(q) ? q.map(x => x.result) : q?.result); };
      t.onerror = () => nein(t.error); t.onabort = () => nein(t.error || new Error('Abgebrochen'));
    });
  } catch (e) {
    if (!nochmal) throw e;
    verbindung = null; return tue(modus, f, false);
  }
}
export async function alles() {
  const [k, v] = await tue('readonly', s => [s.getAllKeys(), s.getAll()]);
  return new Map(k.map((x, i) => [x, v[i]]));
}
export const schreibe = (k, v) => tue('readwrite', s => s.put(v, k));
export const schreibeAlle = paare => tue('readwrite', s => paare.map(([k, v]) => s.put(v, k)));
export const loesche = k => tue('readwrite', s => s.delete(k));
export const ersetzeAlles = paare => tue('readwrite', s => [s.clear(), ...paare.map(([k, v]) => s.put(v, k))]);
