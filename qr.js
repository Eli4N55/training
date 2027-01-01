// Zeichnet einen QR-Code nach ISO 18004, ohne fremdes Skript: Bytes, Fehlerkorrektur M, Größe 1 bis 25. Gelesen wird er mit zxing in scanner.js.
// Je Größe: Korrekturbytes je Block, Blöcke der ersten Art, Datenbytes darin, Blöcke der zweiten Art (ein Datenbyte mehr)
const BLOECKE = [
  [10, 1, 16, 0],
  [16, 1, 28, 0],
  [26, 1, 44, 0],
  [18, 2, 32, 0],
  [24, 2, 43, 0],
  [16, 4, 27, 0],
  [18, 4, 31, 0],
  [22, 2, 38, 2],
  [22, 3, 36, 2],
  [26, 4, 43, 1],
  [30, 1, 50, 4],
  [22, 6, 36, 2],
  [22, 8, 37, 1],
  [24, 4, 40, 5],
  [24, 5, 41, 5],
  [28, 7, 45, 3],
  [28, 10, 46, 1],
  [26, 9, 43, 4],
  [26, 3, 44, 11],
  [26, 3, 41, 13],
  [26, 17, 42, 0],
  [28, 17, 46, 0],
  [28, 4, 47, 14],
  [28, 6, 45, 14],
  [28, 8, 47, 13],
];
const platz = v => {
  const [, a, d, b] = BLOECKE[v - 1];
  return a * d + b * (d + 1);
};

// Rechnen im Körper GF(256) für die Fehlerkorrektur
const EXP = new Uint8Array(512),
  LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const mal = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function korrektur(daten, n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const h = [...g, 0];
    g.forEach((x, k) => {
      h[k + 1] ^= mal(x, EXP[i]);
    });
    g = h;
  }
  const r = new Uint8Array(daten.length + n);
  r.set(daten);
  for (let i = 0; i < daten.length; i++) {
    const f = r[i];
    if (f) for (let k = 1; k <= n; k++) r[i + k] ^= mal(g[k], f);
  }
  return r.subarray(daten.length);
}
function bytes(text) {
  const t = new TextEncoder().encode(text);
  let v = 1;
  while (v <= 25 && t.length + (v < 10 ? 2 : 3) > platz(v)) v++;
  if (v > 25) throw new RangeError('Zu lang für einen QR-Code');
  const bits = [],
    dazu = (w, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((w >> i) & 1);
    };
  dazu(4, 4);
  dazu(t.length, v < 10 ? 8 : 16);
  t.forEach(x => dazu(x, 8));
  dazu(0, Math.min(4, platz(v) * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const d = [];
  for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; d.length < platz(v); i++) d.push(i % 2 ? 0x11 : 0xec);
  const [n, a, l, b] = BLOECKE[v - 1],
    bl = [];
  for (let i = 0, p = 0; i < a + b; i++) {
    const k = i < a ? l : l + 1;
    bl.push(d.slice(p, (p += k)));
  }
  const ko = bl.map(x => korrektur(x, n)),
    r = [];
  for (let i = 0; i <= l; i++) for (const x of bl) if (i < x.length) r.push(x[i]);
  for (let i = 0; i < n; i++) for (const x of ko) r.push(x[i]);
  return { v, r };
}
const MASKEN = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  x => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];
// Strafpunkte nach der Norm: lange Reihen, Blöcke, Muster wie die Ecken, zu viel Schwarz oder Weiß
function strafe(m) {
  const n = m.length;
  let p = 0,
    schwarz = 0;
  const reihe = z => {
    let lauf = 0,
      s = '';
    for (let i = 0; i < n; i++) {
      lauf = i && z(i) === z(i - 1) ? lauf + 1 : 1;
      if (lauf === 5) p += 3;
      else if (lauf > 5) p++;
      s += z(i);
    }
    for (const q of ['10111010000', '00001011101']) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) p += 40;
  };
  for (let a = 0; a < n; a++) {
    reihe(i => m[a][i]);
    reihe(i => m[i][a]);
    for (let b = 0; b < n; b++) {
      schwarz += m[a][b];
      if (a && b && m[a][b] === m[a - 1][b] && m[a][b] === m[a][b - 1] && m[a][b] === m[a - 1][b - 1]) p += 3;
    }
  }
  return p + Math.floor(Math.abs(schwarz * 20 - n * n * 10) / (n * n)) * 10;
}
// Gibt das Muster als Zeilen aus 0 und 1 zurück
export function muster(text) {
  const { v, r } = bytes(text),
    n = v * 4 + 17,
    m = Array.from({ length: n }, () => Array(n).fill(0)),
    fest = Array.from({ length: n }, () => Array(n).fill(false));
  const setze = (x, y, w) => {
    if (x >= 0 && y >= 0 && x < n && y < n) {
      m[y][x] = w ? 1 : 0;
      fest[y][x] = true;
    }
  };
  for (let i = 0; i < n; i++) {
    setze(6, i, i % 2 === 0);
    setze(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [
    [3, 3],
    [n - 4, 3],
    [3, n - 4],
  ])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y));
        setze(cx + x, cy + y, d !== 2 && d !== 4);
      }
  if (v > 1) {
    const k = Math.floor(v / 7) + 2,
      s = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2,
      o = [6, ...Array.from({ length: k - 1 }, (_, i) => n - 7 - s * (k - 2 - i))];
    for (const y of o)
      for (const x of o)
        if (!((x === 6 && y === 6) || (x === 6 && y === n - 7) || (x === n - 7 && y === 6)))
          for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) setze(x + a, y + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
  }
  if (v > 6) {
    let e = v;
    for (let i = 0; i < 12; i++) e = (e << 1) ^ ((e >> 11) * 0x1f25);
    const b = (v << 12) | e;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3),
        c = Math.floor(i / 3);
      setze(a, c, (b >> i) & 1);
      setze(c, a, (b >> i) & 1);
    }
  }
  const format = maske => {
    let e = maske;
    for (let i = 0; i < 10; i++) e = (e << 1) ^ ((e >> 9) * 0x537);
    const b = ((maske << 10) | e) ^ 0x5412,
      w = i => (b >> i) & 1; // M hat die Kennung 00
    for (let i = 0; i < 6; i++) setze(8, i, w(i));
    setze(8, 7, w(6));
    setze(8, 8, w(7));
    setze(7, 8, w(8));
    for (let i = 9; i < 15; i++) setze(14 - i, 8, w(i));
    for (let i = 0; i < 8; i++) setze(n - 1 - i, 8, w(i));
    for (let i = 8; i < 15; i++) setze(8, n - 15 + i, w(i));
    setze(8, n - 8, 1);
  };
  format(0);
  let i = 0;
  for (let re = n - 1; re >= 1; re -= 2) {
    if (re === 6) re = 5;
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 2; j++) {
        const x = re - j,
          y = (re + 1) & 2 ? k : n - 1 - k;
        if (!fest[y][x] && i < r.length * 8) {
          m[y][x] = (r[i >> 3] >> (7 - (i & 7))) & 1;
          i++;
        }
      }
  }
  let best = null;
  const wende = f => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fest[y][x] && !f(x, y)) m[y][x] ^= 1;
  };
  MASKEN.forEach((f, k) => {
    wende(f);
    format(k);
    const p = strafe(m);
    if (!best || p < best.p) best = { p, k };
    wende(f);
  });
  wende(MASKEN[best.k]);
  format(best.k);
  return m;
}

/* ---------- Das Aussehen: runde Punkte und weiche Ecken ---------- */
// Gibt zwei Formen als SVG-Pfad zurück, damit Seite und Karte denselben Code zeichnen: die Punkte und die drei Ecken.
// Lesbar bleibt er, weil Kameras nur auf die Mitte jedes Kästchens schauen.
export function qrFormen(text) {
  const m = muster(text),
    n = m.length;
  const inEcke = (x, y) => ((x < 7 || x >= n - 7) && y < 7) || (x < 7 && y >= n - 7);
  const punkt = (x, y) => `M${x + 0.03} ${y + 0.5}a.47 .47 0 1 0 .94 0a.47 .47 0 1 0-.94 0z`;
  const rund = (x, y, g, r) => {
    const l = g - 2 * r;
    return `M${x + r} ${y}h${l}a${r} ${r} 0 0 1 ${r} ${r}v${l}a${r} ${r} 0 0 1-${r} ${r}h-${l}a${r} ${r} 0 0 1-${r}-${r}v-${l}a${r} ${r} 0 0 1 ${r}-${r}z`;
  };

  let punkte = '';
  m.forEach((zeile, y) =>
    zeile.forEach((an, x) => {
      if (an && !inEcke(x, y)) punkte += punkt(x, y);
    })
  );
  const ecken = [
    [0, 0],
    [n - 7, 0],
    [0, n - 7],
  ]
    .map(([x, y]) => rund(x, y, 7, 2.1) + rund(x + 1, y + 1, 5, 1.3) + rund(x + 2, y + 2, 3, 0.95))
    .join('');
  return { n, punkte, ecken }; // Die Ecken mit der Regel evenodd füllen, sonst fehlt das Loch
}
export const TINTE = '#1c1c1e';
// Die Farbe für die Ecken: so weit abgedunkelt, dass sie auf Weiß klar zu erkennen ist
export function eckfarbe(farbe) {
  const teile = [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16)),
    hell = f => teile.map(t => ((t * f) / 255) ** 2.2).reduce((a, t, i) => a + t * [0.2126, 0.7152, 0.0722][i], 0);
  let f = 1;
  while (hell(f) > 0.16) f -= 0.02;
  return `rgb(${teile.map(t => Math.round(t * f)).join(', ')})`;
}
// Immer dunkel auf weiß mit vier Kästchen Rand, auch im dunklen Modus. Sonst lesen ihn manche Kameras nicht.
export function qrBild(text, name = 'QR-Code', farbe = '#000000') {
  const { n, punkte, ecken } = qrFormen(text);
  return `<svg class="qr" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="${name}"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${punkte}" fill="${TINTE}"/><path d="${ecken}" fill="${eckfarbe(farbe)}" fill-rule="evenodd"/></svg>`;
}
