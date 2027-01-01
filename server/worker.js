// Postfach für den Bereich „Freunde“, ein Cloudflare Worker mit einem KV-Speicher namens BOX. Anleitung in README.md.
// Hier liegen nur verschlüsselte Päckchen. Der Schlüssel steckt im Code, den sich Freunde zeigen, und kommt hier nie an.
// Ein Fach gehört dem, der das Geheimnis kennt: Die Fachnummer ist der Anfang vom SHA-256-Hash des Geheimnisses. Lesen geht mit der Fachnummer.
const ERLAUBT = 'https://eli4n55.github.io',
  MAX = 12 * 1024,
  TAGE = 120; // 12 KB, damit ein kleines Profilbild hineinpasst
const KOPF = {
  'Access-Control-Allow-Origin': ERLAUBT,
  'Vary': 'Origin',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'",
};
const antwort = (status, inhalt = null, mehr = {}) => new Response(inhalt, { status, headers: { ...KOPF, ...mehr } });

async function gehoertMir(anfrage, fach) {
  const g = /^Bearer ([0-9a-f]{64})$/.exec(anfrage.headers.get('Authorization') || '')?.[1];
  if (!g) return false;
  const h = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      Uint8Array.from(g.match(/../g), x => parseInt(x, 16))
    )
  );
  return [...h.subarray(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('') === fach;
}

export default {
  async fetch(anfrage, env) {
    if (anfrage.headers.get('Origin') !== ERLAUBT) return antwort(403);
    if (anfrage.method === 'OPTIONS')
      return antwort(204, null, {
        'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '86400',
      });
    const fach = /^\/([0-9a-f]{32})$/.exec(new URL(anfrage.url).pathname)?.[1];
    if (!fach) return antwort(404);
    try {
      if (anfrage.method === 'GET') {
        const p = await env.BOX.get(fach, 'arrayBuffer');
        return p ? antwort(200, p, { 'Content-Type': 'application/octet-stream' }) : antwort(404);
      }
      if (anfrage.method !== 'PUT' && anfrage.method !== 'DELETE') return antwort(405);
      if (!(await gehoertMir(anfrage, fach))) return antwort(403);
      if (anfrage.method === 'DELETE') {
        await env.BOX.delete(fach);
        return antwort(204);
      }
      if (Number(anfrage.headers.get('Content-Length')) > MAX) return antwort(413);
      const p = await anfrage.arrayBuffer();
      if (!p.byteLength || p.byteLength > MAX) return antwort(413);
      await env.BOX.put(fach, p, { expirationTtl: TAGE * 86400 });
      return antwort(204);
    } catch {
      return antwort(503);
    } // Zum Beispiel, wenn das kostenlose Kontingent für heute aufgebraucht ist
  },
};
