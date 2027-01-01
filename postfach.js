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
