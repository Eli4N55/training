// Das verschlüsselte Postfach für „Freunde“. Verschlüsselt und entschlüsselt wird nur hier auf dem Handy. Der Server dazu steht in server/worker.js.
// Die Serveradresse steht nur an einer Stelle: in index.html in der Content-Security-Policy bei connect-src, hinter den Adressen von Open Food Facts.
// Steht dort keine, ist dieser ganze Teil aus.
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join(''),
  ausHex = t => Uint8Array.from(t.match(/../g) || [], x => parseInt(x, 16));
export const SERVER = (
  /connect-src ([^;]*)/
    .exec(globalThis.document?.querySelector('meta[http-equiv=Content-Security-Policy]')?.content || '')?.[1]
    .split(/\s+/)
    .find(x => /^https?:\/\//.test(x) && !/\.openfoodfacts\.org$/.test(x)) || ''
).replace(/\/$/, '');
const zufall = n => crypto.getRandomValues(new Uint8Array(n));

// geheim: nur damit darf man schreiben und löschen. fach: die Nummer zum Lesen. key: der Schlüssel, er steht nur im Code für Freunde.
export async function neuesFach() {
  const g = zufall(32);
  return { geheim: hex(g), fach: hex(new Uint8Array(await crypto.subtle.digest('SHA-256', g)).subarray(0, 16)), key: hex(zufall(16)) };
}

/* ---------- Ein Scan reicht ---------- */
// Wer einen Code scannt, legt seinen eigenen in einen Briefkasten vom anderen. Jeder hat acht davon, falls mehrere kurz nacheinander scannen.
// Nummer und Geheimnis der Briefkästen folgen aus dem Schlüssel im Code, darum kann jeder Freund dort etwas einwerfen.
// Lesen kann es nur der Empfänger: Der Brief ist zusätzlich mit seinem öffentlichen Schlüssel verschlossen (ECDH P-256, HKDF, AES-GCM). Sonst könnten Freunde die Codes untereinander mitlesen.
export const PLAETZE = 8;
const utf = t => new TextEncoder().encode(t),
  sha = async (t, key) => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...utf(t), ...ausHex(key)]))),
  KURVE = { name: 'ECDH', namedCurve: 'P-256' };
export async function briefkasten(key, i) {
  const geheim = hex(await sha(`training-brief-${i}`, key));
  return { geheim, fach: hex((await sha('', geheim)).subarray(0, 16)), key };
}
export async function neuerBrief() {
  const k = await crypto.subtle.generateKey(KURVE, true, ['deriveBits']),
    roh = async (art, x) => hex(new Uint8Array(await crypto.subtle.exportKey(art, x)));
  return { pub: await roh('raw', k.publicKey), priv: await roh('pkcs8', k.privateKey) };
}
// Jeder Brief hat ein eigenes Schlüsselpaar und damit einen eigenen Schlüssel. Darum darf der Startwert hier fest sein.
const NULL12 = new Uint8Array(12);
async function briefSchluessel(privat, pub, einmal, empfaenger, art) {
  const offen = await crypto.subtle.importKey('raw', pub, KURVE, false, []),
    z = await crypto.subtle.deriveBits({ name: 'ECDH', public: offen }, privat, 256),
    info = new Uint8Array([...utf('training-brief'), ...einmal, ...empfaenger]);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info },
    await crypto.subtle.importKey('raw', z, 'HKDF', false, ['deriveKey']),
    { name: 'AES-GCM', length: 128 },
    false,
    [art]
  );
}
export async function verschliesse(t, pubHex) {
  const k = await crypto.subtle.generateKey(KURVE, false, ['deriveBits']),
    einmal = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)),
    pub = ausHex(pubHex),
    s = await briefSchluessel(k.privateKey, pub, einmal, pub, 'encrypt');
  return new Uint8Array([...einmal, ...new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: NULL12 }, s, utf(t)))]);
}
export async function oeffneBrief(p, { pub, priv }) {
  const einmal = p.subarray(0, 65),
    privat = await crypto.subtle.importKey('pkcs8', ausHex(priv), KURVE, false, ['deriveBits']),
    s = await briefSchluessel(privat, einmal, einmal, ausHex(pub), 'decrypt');
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: NULL12 }, s, p.subarray(65)));
}
// Ein Bizeps für das so und so vielte Training von jemandem. Wer dessen Code nicht hat, sieht nur acht zufällige Bytes.
export const marke = async (key, n) => hex((await sha(`training-bizeps-${n}-`, key)).subarray(0, 8));

const schluessel = (key, art) => crypto.subtle.importKey('raw', ausHex(key), 'AES-GCM', false, [art]);
// Die Fachnummer ist mit abgesichert. So kann der Server kein fremdes Päckchen unterschieben.
const art = (iv, fach) => ({ name: 'AES-GCM', iv, additionalData: ausHex(`01${fach}`) });
export async function verschluessle(bytes, { fach, key }) {
  const iv = zufall(12),
    g = new Uint8Array(await crypto.subtle.encrypt(art(iv, fach), await schluessel(key, 'encrypt'), bytes)),
    p = new Uint8Array(12 + g.length);
  p.set(iv);
  p.set(g, 12);
  return p;
}
export async function entschluessle(p, { fach, key }) {
  return new Uint8Array(await crypto.subtle.decrypt(art(p.subarray(0, 12), fach), await schluessel(key, 'decrypt'), p.subarray(12)));
}

async function frag(fach, o = {}) {
  const a = new AbortController(),
    t = setTimeout(() => a.abort(), 12000);
  try {
    const r = await fetch(`${SERVER}/${fach}`, {
      ...o,
      signal: a.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    });
    return { status: r.status, p: r.ok && !o.method ? new Uint8Array(await r.arrayBuffer()) : null };
  } finally {
    clearTimeout(t);
  }
}
// keepalive nur, wenn die App gerade zugeht. Dann geht der neue Stand noch raus.
const mit = (method, geheim, body) => ({
  method,
  body,
  ...(globalThis.document?.hidden ? { keepalive: true } : {}),
  headers: { Authorization: `Bearer ${geheim}`, ...(body ? { 'Content-Type': 'application/octet-stream' } : {}) },
});
export async function lege(bytes, f) {
  const { status } = await frag(f.fach, mit('PUT', f.geheim, await verschluessle(bytes, f)));
  if (status !== 204) throw Error(`Server ${status}`);
}
// 403 heißt, das Geheimnis passt nicht zum Fach. Dann gibt es hier nichts zu löschen, und ein neuer Versuch hilft nicht.
export async function leere({ fach, geheim }) {
  const { status } = await frag(fach, mit('DELETE', geheim));
  if (![204, 403, 404].includes(status)) throw Error(`Server ${status}`);
}
// Ergebnis: die entschlüsselten Bytes oder null, wenn das Fach leer ist. Wirft einen Fehler, wenn der Server weg ist oder jemand am Päckchen gedreht hat.
export async function hole(f) {
  const { status, p } = await frag(f.fach);
  if (status === 404) return null;
  if (!p || p.length < 29 || p.length > 20000) throw Error(`Server ${status}`);
  return entschluessle(p, f);
}
