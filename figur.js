// 3D-Figur: kleiner eigener WebGL-Zeichner. Alle Körperteile und Geräte bestehen aus Kugeln, Zylindern und Quadern.
import { MUSTER, posenVon, rumpf } from './posen.js';

/* ---------- Rechnen mit Vektoren ---------- */
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(...a), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const senk = (v, d) => { const r = sub(v, mul(d, dot(v, d))); return len(r) < 1e-4 ? null : norm(r); }, R = Math.PI / 180;
// Rechtwinkliges Achsensystem: y entlang d, z möglichst Richtung "vorn"
function achsen(d, vorn) { const y = norm(d), z = senk(vorn, y) || senk([0, 0, 1], y) || senk([1, 0, 0], y); return [cross(y, z), y, z]; }
// Zwei Knochen: Gelenk zwischen a und Ziel z, Knick in Richtung "pol"
function gelenk(a, z, l1, l2, pol) {
  let d = sub(z, a), D = len(d); const max = (l1 + l2) * 0.9995, min = Math.abs(l1 - l2) * 1.02 + 0.01; if (D > max) { d = mul(d, max / D); D = max; } if (D < min) { d = mul(norm(D < 1e-5 ? pol : d), min); D = min; }
  const n = norm(d), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = senk(pol, n) || senk([0, 0, 1], n) || [1, 0, 0];
  return { m: add(a, add(mul(n, x), mul(p, h))), e: add(a, d), p };
}

/* ---------- Bühne: sammelt Körper als Instanzen ---------- */
export class Szene {
  constructor() { this.k = []; this.z = []; this.q = []; }
  ell(m, [X, Y, Z], [rx, ry, rz], f) { this.k.push(...mul(X, rx), ...mul(Y, ry), ...mul(Z, rz), ...m, f[0], f[1], f[2], f[3] || 0); }
  kugel(m, r, f) { this.ell(m, [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [r, r, r], f); }
  stab(a, b, r, f) { const d = sub(b, a), l = len(d); if (l < 1e-4) return; const [X, Y, Z] = achsen(d, [0.3, 0.2, 1]); this.z.push(...mul(X, r), ...mul(Y, l / 2), ...mul(Z, r), ...mix(a, b, 0.5), ...f, 0); }
  rohr(a, b, r, f) { this.stab(a, b, r, f); this.kugel(a, r, f); this.kugel(b, r, f); }
  quader(m, [lx, ly, lz], f, neig = 0, dreh = 0) { const c = Math.cos(neig * R), s = Math.sin(neig * R), C = Math.cos(dreh * R), S = Math.sin(dreh * R), Y = [s * S, c, s * C], Z = [c * S, -s, c * C], X = [C, 0, -S]; this.q.push(...mul(X, lx / 2), ...mul(Y, ly / 2), ...mul(Z, lz / 2), ...m, ...f, 0); }
}

/* ---------- Körper ---------- */
const GRAU = [0.62, 0.66, 0.73], HAUT = [0.70, 0.74, 0.80];
export function koerper(s, p, farbe) {
  const F = farbe, G = GRAU;
  const frei = (u, v) => { const U = norm(u), Vv = senk(v, U); return [cross(U, Vv), U, Vv]; };
  const { Bp, Bc, Bm, T, C, SC } = rumpf(p), P = p.p, o = (B, m, x, y, z) => add(m, add(mul(B[0], x), add(mul(B[1], y), mul(B[2], z))));
  // Rumpf
  s.ell(o(Bp, P, 0, 0.03, 0), Bp, [0.148, 0.115, 0.10], G); s.ell(o(Bm, T, 0, -0.02, 0.005), Bm, [0.128, 0.15, 0.092], G); s.ell(o(Bc, C, 0, 0.0, 0), Bc, [0.158, 0.185, 0.112], G);
  for (const x of [-1, 1]) {
    for (let i = 0; i < 3; i++) { const B = i < 1 ? Bp : i < 2 ? Bm : Bc, m = i < 1 ? o(Bp, P, x * 0.036, 0.085, 0.080) : i < 2 ? o(Bm, T, x * 0.038, -0.012, 0.085) : o(Bc, C, x * 0.040, -0.105, 0.083); s.ell(m, B, [0.040, 0.037, 0.016], F('ba')); }
    s.ell(o(Bm, T, x * 0.105, -0.025, 0.02), Bm, [0.036, 0.10, 0.062], F('ba'));
    const pv = add(Bc[2], mul(Bc[0], x * 0.34)); s.ell(o(Bc, C, x * 0.074, 0.036, 0.076), achsen(add(Bc[1], mul(Bc[0], x * -0.22)), pv), [0.086, 0.056, 0.033], F('br')); s.ell(o(Bc, C, x * 0.090, 0.082, 0.062), achsen(add(Bc[1], mul(Bc[0], x * -0.42)), pv), [0.082, 0.042, 0.034], F('br'));
    s.ell(o(Bc, C, x * 0.112, -0.025, -0.046), achsen(add(Bc[1], mul(Bc[0], x * 0.30)), Bc[2]), [0.060, 0.140, 0.056], F('la')); s.ell(o(Bc, C, x * 0.070, -0.095, -0.066), achsen(add(Bc[1], mul(Bc[0], x * 0.52)), Bc[2]), [0.050, 0.125, 0.036], F('la'));
    s.ell(o(Bc, C, x * 0.050, 0.060, -0.086), achsen(add(Bc[1], mul(Bc[0], x * 0.36)), Bc[2]), [0.050, 0.112, 0.032], F('or')); s.ell(o(Bc, C, x * 0.098, 0.085, -0.076), achsen(add(Bc[1], mul(Bc[0], x * 0.9)), Bc[2]), [0.040, 0.072, 0.034], F('or')); s.ell(o(Bc, C, x * 0.075, 0.16, -0.022), achsen(add(mul(Bc[0], x), mul(Bc[1], -0.45)), Bc[2]), [0.036, 0.082, 0.042], F('or'));
    s.ell(o(Bm, T, x * 0.034, -0.03, -0.078), Bm, [0.029, 0.125, 0.028], F('ur'));
    s.ell(o(Bp, P, x * 0.132, 0.045, -0.012), Bp, [0.036, 0.07, 0.056], F('ab')); s.ell(o(Bp, P, x * 0.074, -0.018, -0.072), Bp, [0.083, 0.088, 0.075], F('ge'));
  }
  const Bk = p.kopfHoch ? frei(p.kopfHoch, Bc[2]) : dreh2(Bc, p.kopf || 0), N = add(C, mul(Bc[1], 0.165)), K = add(N, mul(norm(add(Bc[1], mul(Bk[1], 1.5))), 0.155));
  s.stab(add(C, mul(Bc[1], 0.12)), K, 0.047, HAUT); s.ell(add(K, mul(Bk[1], 0.034)), Bk, [0.072, 0.092, 0.088], HAUT); s.ell(o(Bk, K, 0, -0.012, 0.018), Bk, [0.057, 0.082, 0.070], HAUT); for (const x of [-1, 1]) s.ell(o(Bk, K, x * 0.072, 0.012, -0.004), Bk, [0.011, 0.026, 0.017], HAUT); s.ell(o(Bk, K, 0, 0.012, 0.086), Bk, [0.011, 0.024, 0.013], HAUT);
  // Arme: Ziel ist die Mitte der Faust
  const H = [], E = [];
  for (const x of [-1, 1]) {
    const q = x < 0 ? { h: p.hl ?? spiegel(p.h), e: p.el2 ?? spiegel(p.el) } : { h: p.hr ?? p.h, e: p.er2 ?? p.el }, sch = p.schulter || [0, 0], S = o(Bc, SC, x * 0.178, sch[0], sch[1]);
    const g = gelenk(S, q.h, 0.285, 0.315, q.e || [x * 0.6, -0.7, -0.5]), U = norm(sub(g.m, S)), A = norm(sub(g.e, g.m)), B1 = achsen(U, mul(g.p, -1)), B2 = achsen(A, mul(g.p, -1)); H.push(g.e); E.push(g.m);
    const aussen = senk(mul(Bc[0], x), U) || B1[0], Dv = senk(Bc[2], U) || B1[2], ob = senk(Bc[1], U);
    const seit = ob ? norm(add(mul(aussen, 1 - Math.min(1, Math.max(0, dot(U, mul(Bc[0], x))))), mul(ob, Math.max(0, dot(U, mul(Bc[0], x)))))) : aussen;
    s.kugel(S, 0.052, G); const db = (r, m) => s.ell(add(add(S, mul(U, 0.045)), mul(r, 0.026)), achsen(U, r), [0.042, 0.074, 0.034], F(m)); db(seit, 'ss'); db(Dv, 'sv'); db(mul(Dv, -1), 'sh');
    s.stab(S, g.m, 0.031, G); s.ell(add(add(S, mul(U, 0.165)), mul(B1[2], 0.021)), B1, [0.034, 0.088, 0.031], F('bi')); s.ell(add(add(S, mul(U, 0.15)), mul(B1[2], -0.02)), B1, [0.037, 0.10, 0.034], F('tr'));
    s.kugel(g.m, 0.034, G); s.stab(g.m, add(g.m, mul(A, 0.26)), 0.023, HAUT); s.ell(add(g.m, mul(A, 0.085)), B2, [0.037, 0.10, 0.035], F('ua')); s.ell(add(g.m, mul(A, 0.305)), B2, [0.036, 0.048, 0.031], HAUT);
  }
  // Beine
  const Fu = [];
  for (const x of [-1, 1]) {
    const f = x < 0 ? p.fl ?? spiegel(p.f) : p.fr ?? p.f, kn = x < 0 ? p.kl ?? spiegel(p.kn) : p.kr ?? p.kn, Hf = o(Bp, P, x * 0.092, -0.035, 0), g = gelenk(Hf, f, 0.43, 0.42, kn || [x * 0.12, 0.1, 1]);
    const U = norm(sub(g.m, Hf)), A = norm(sub(g.e, g.m)), B1 = achsen(U, g.p), B2 = achsen(A, g.p), a = senk(mul(Bp[0], x), U) || B1[0]; Fu.push(g.e);
    s.stab(Hf, g.m, 0.05, G); s.kugel(Hf, 0.078, G); s.ell(add(add(Hf, mul(U, 0.215)), mul(B1[2], 0.028)), B1, [0.05, 0.185, 0.048], F('qu'));
    s.ell(add(add(add(Hf, mul(U, 0.23)), mul(a, 0.036)), mul(B1[2], 0.01)), B1, [0.042, 0.165, 0.05], F('qu')); s.ell(add(add(add(Hf, mul(U, 0.325)), mul(a, -0.03)), mul(B1[2], 0.02)), B1, [0.034, 0.075, 0.038], F('qu'));
    for (const y of [-1, 1]) s.ell(add(add(add(Hf, mul(U, 0.24)), mul(B1[2], -0.036)), mul(a, y * 0.022)), B1, [0.034, 0.165, 0.036], F('bb'));
    s.ell(add(add(Hf, mul(U, 0.13)), mul(a, -0.042)), B1, [0.038, 0.13, 0.052], F('ad'));
    s.kugel(g.m, 0.051, G); s.stab(g.m, add(g.m, mul(A, 0.40)), 0.03, HAUT); for (const y of [-1, 1]) s.ell(add(add(add(g.m, mul(A, 0.13)), mul(B2[2], -0.027)), mul(a, y * 0.017)), B2, [0.033, 0.105, 0.036], F('wa'));
    s.ell(add(add(g.m, mul(A, 0.17)), mul(B2[2], 0.012)), B2, [0.034, 0.14, 0.03], HAUT); s.kugel(g.e, 0.036, HAUT);
    const fd = x < 0 ? p.fdl ?? spiegel(p.fd) : p.fdr ?? p.fd, v = senk(fd || g.p, norm(p.sohle || (fd ? cross(cross(A, fd), fd) : A))) || g.p, d = fd ? norm(fd) : v, un = senk(A, d) || [0, -1, 0]; s.ell(add(add(g.e, mul(d, 0.062)), mul(un, 0.038)), achsen(un, d), [0.043, 0.036, 0.125], [0.30, 0.33, 0.37]);
  }
  return { H, E, Fu, P, C, SC, Bc, Bp, K };
}
const spiegel = v => v && [-v[0], v[1], v[2]];
function dreh2([X, Y, Z], phi) { const a = phi * R; return [X, add(mul(Y, Math.cos(a)), mul(Z, Math.sin(a))), add(mul(Z, Math.cos(a)), mul(Y, -Math.sin(a)))]; }

/* ---------- Netze ---------- */
function netzKugel(b = 22, h = 14) { const v = [], i = []; for (let y = 0; y <= h; y++) for (let x = 0; x <= b; x++) { const t = Math.PI * y / h, f = 2 * Math.PI * x / b, n = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; v.push(...n, ...n); } for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const a = y * (b + 1) + x, c = a + b + 1; i.push(a, a + 1, c, a + 1, c + 1, c); } return [v, i]; }
function netzZylinder(b = 26) { const v = [], i = []; for (let x = 0; x <= b; x++) { const f = 2 * Math.PI * x / b, c = Math.cos(f), s = Math.sin(f); v.push(c, -1, s, c, 0, s, c, 1, s, c, 0, s); } for (let x = 0; x < b; x++) { const a = x * 2; i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } for (const y of [-1, 1]) { const m = v.length / 6; v.push(0, y, 0, 0, y, 0); for (let x = 0; x <= b; x++) { const f = 2 * Math.PI * x / b; v.push(Math.cos(f), y, Math.sin(f), 0, y, 0); } for (let x = 0; x < b; x++) y > 0 ? i.push(m, m + x + 2, m + x + 1) : i.push(m, m + x + 1, m + x + 2); } return [v, i]; }
function netzQuader(n = 5, r = 0.16) { const v = [], i = [], ax = [[0, 1, 2], [1, 2, 0], [2, 0, 1]]; for (const [a, b, c] of ax) for (const s of [-1, 1]) { const m = v.length / 6; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { const p = [0, 0, 0], st = k => { const t = k / n * 2 - 1; return Math.sign(t) * Math.abs(t) ** 0.6; }; p[a] = s; p[b] = st(x); p[c] = st(y); const q = p.map(w => Math.max(-1 + r, Math.min(1 - r, w))), d = norm(p.map((w, k) => w - q[k])); v.push(...q.map((w, k) => w + d[k] * r), ...d); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = m + y * (n + 1) + x, g = e + n + 1; s > 0 ? i.push(e, e + 1, g, e + 1, g + 1, g) : i.push(e, g, e + 1, e + 1, g, g + 1); } } return [v, i]; }

const VS = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 a;layout(location=3) in vec3 b;layout(location=4) in vec3 c;layout(location=5) in vec3 d;layout(location=6) in vec4 f;
uniform mat4 M;uniform float S;uniform vec3 L;out vec3 vn;out vec3 vp;out vec4 vf;
void main(){vec3 w=a*p.x+b*p.y+c*p.z+d;if(S>.5){w-=L*(w.y/L.y);w.y=.003;}vp=w;vn=a*(n.x/dot(a,a))+b*(n.y/dot(b,b))+c*(n.z/dot(c,c));vf=f;gl_Position=M*vec4(w,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 vn;in vec3 vp;in vec4 vf;uniform float S;uniform vec3 L;uniform vec3 A;out vec4 o;
void main(){if(S>.5){o=vec4(0.,0.,0.,.42);return;}vec3 N=normalize(vn),V=normalize(A-vp),H=normalize(L+V);float d=dot(N,L)*.5+.5;d*=d;float h=N.y*.5+.5,r=pow(1.-max(dot(N,V),0.),3.),s=pow(max(dot(N,H),0.),36.);
vec3 k=vf.rgb*(d*.92+h*.26+.10)+r*.20*vec3(.7,.82,1.)+s*.13+vf.rgb*vf.a;o=vec4(k,1.);}`;
const BVS = `#version 300 es
layout(location=0) in vec2 p;uniform mat4 M;out vec2 q;void main(){q=p;gl_Position=M*vec4(p.x*1.5,0.,p.y*1.5,1.);}`;
const BFS = `#version 300 es
precision highp float;in vec2 q;uniform vec3 T;out vec4 o;void main(){float r=length(q),a=smoothstep(1.,.15,r);float l=smoothstep(.012,.0,abs(r-.62))*.10;o=vec4(T*(a*.85+l),a*.85);}`;

function mat(e, z, fov, seite) { const f = 1 / Math.tan(fov / 2), n = 0.1, w = 30, F = norm(sub(e, z)), X = norm(cross([0, 1, 0], F)), Y = cross(F, X), P = [f / seite, f, (w + n) / (n - w), 2 * w * n / (n - w)]; const V = [X[0], Y[0], F[0], 0, X[1], Y[1], F[1], 0, X[2], Y[2], F[2], 0, -dot(X, e), -dot(Y, e), -dot(F, e), 1], m = new Float32Array(16); for (let k = 0; k < 4; k++) { m[k * 4] = V[k * 4] * P[0]; m[k * 4 + 1] = V[k * 4 + 1] * P[1]; m[k * 4 + 2] = V[k * 4 + 2] * P[2] + (k === 3 ? P[3] : 0); m[k * 4 + 3] = -V[k * 4 + 2]; } return m; }

export function zeichner(leinwand) {
  const gl = leinwand.getContext('webgl2', { antialias: true, alpha: true, stencil: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, q] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
  const P = prog(VS, FS), Q = prog(BVS, BFS), u = Object.fromEntries(['M', 'S', 'L', 'A'].map(n => [n, gl.getUniformLocation(P, n)])), ub = { M: gl.getUniformLocation(Q, 'M'), T: gl.getUniformLocation(Q, 'T') };
  const netze = [netzKugel(), netzZylinder(), netzQuader()].map(([v, i]) => {
    const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l * 12); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(i), gl.STATIC_DRAW); const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let l = 0; l < 5; l++) { gl.enableVertexAttribArray(2 + l); gl.vertexAttribPointer(2 + l, l < 4 ? 3 : 4, gl.FLOAT, false, 64, l * 12); gl.vertexAttribDivisor(2 + l, 1); } return { a, inst, n: i.length };
  });
  const boden = gl.createVertexArray(); gl.bindVertexArray(boden); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  return {
    gl, zeichne(s, { gier = 35, nick = 12, weit = 4.6, ziel = [0, 0.9, 0], ton = [0.10, 0.12, 0.15] } = {}) { // ton = null: ohne Bodenlicht
      const Li = norm([Math.sin((gier - 38) * R) * 0.72, 1, Math.cos((gier - 38) * R) * 0.72]), b = leinwand.width, h = leinwand.height, g = gier * R, k = nick * R, A = add(ziel, mul([Math.sin(g) * Math.cos(k), Math.sin(k), Math.cos(g) * Math.cos(k)], weit)), M = mat(A, ziel, 0.5, b / h);
      gl.viewport(0, 0, b, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.DEPTH_TEST); if (ton) { gl.useProgram(Q); gl.uniformMatrix4fv(ub.M, false, M); gl.uniform3fv(ub.T, ton); gl.bindVertexArray(boden); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.useProgram(P); gl.uniformMatrix4fv(u.M, false, M); gl.uniform3fv(u.L, Li); gl.uniform3fv(u.A, A); const d = [s.k, s.z, s.q].map(x => new Float32Array(x)); netze.forEach((n, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, n.inst); gl.bufferData(gl.ARRAY_BUFFER, d[i], gl.DYNAMIC_DRAW); });
      const alle = () => netze.forEach((n, i) => { if (d[i].length) { gl.bindVertexArray(n.a); gl.drawElementsInstanced(gl.TRIANGLES, n.n, gl.UNSIGNED_SHORT, 0, d[i].length / 16); } });
      gl.uniform1f(u.S, 1); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); alle(); gl.disable(gl.STENCIL_TEST);
      gl.uniform1f(u.S, 0); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); alle(); gl.bindVertexArray(null);
    },
  };
}

/* ---------- Eine Übung zeigen ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const gibtFigur = id => !!MUSTER[id];
// Kamera so stellen, dass die Figur das Bild füllt. Geräte dürfen am Rand abgeschnitten sein.
const messen = new Map();
function punkte(id, u) {
  if (messen.has(id)) return messen.get(id); const a = [], g = [];
  for (const t of MUSTER[id].rund ? [0, 0.25, 0.5, 0.75] : [0, 0.5, 1]) { const s = new Szene(), { pose, geraet } = posenVon(id, t), k = koerper(s, pose, () => GRAU); const n = s.k.length; geraet?.(s, k, GRAU); const nimm = (l, ziel, von = 0, bis = l.length) => { for (let i = von; i < bis; i += 16) ziel.push([l[i + 9], l[i + 10], l[i + 11], [0, 1, 2].map(j => l.slice(i + j * 3, i + j * 3 + 3))]); }; nimm(s.k, a, 0, n); nimm(s.k, g, n); nimm(s.z, g); nimm(s.q, g); }
  messen.set(id, [a, g]); return [a, g];
}
export function rahmen(id, u, gier, nick, seite, rand = 0.24) {
  const [a, g] = punkte(id, u), y = gier * R, k = nick * R, F = [Math.sin(y) * Math.cos(k), Math.sin(k), Math.cos(y) * Math.cos(k)], X = norm(cross([0, 1, 0], F)), Y = cross(F, X);
  const box = l => { const b = [9, -9, 9, -9, 9, -9]; for (const p of l) [X, Y, F].forEach((e, i) => { const m = dot(p, e), w = Math.hypot(...p[3].map(q => dot(q, e))); b[i * 2] = Math.min(b[i * 2], m - w); b[i * 2 + 1] = Math.max(b[i * 2 + 1], m + w); }); return b; };
  const b = box(a), q = box(g); for (const i of [0, 2]) { b[i] = Math.max(b[i] - rand, Math.min(b[i], q[i])); b[i + 1] = Math.min(b[i + 1] + rand, Math.max(b[i + 1], q[i + 1])); }
  const [cx, cy, cf] = [0, 2, 4].map(i => (b[i] + b[i + 1]) / 2), t = Math.tan(0.25), weit = Math.max((b[3] - b[2]) / 2 / t, (b[1] - b[0]) / 2 / t / seite) * 1.03 + (b[5] - b[4]) / 2 * 0.8;
  return { ziel: add(mul(X, cx), add(mul(Y, cy), mul(F, cf))), weit };
}
const CARDIO = { prim: ['qu', 'ge', 'bb', 'wa'], sek: [] };
export function bild(id, t, u, ton) {
  if (u.art === 'cardio') u = id === 'ca-ruder' ? { prim: ['qu', 'ge', 'la', 'or'], sek: ['bb', 'bi', 'ur'] } : id === 'ca-air' || id === 'ca-cross' ? { ...CARDIO, sek: ['br', 'la', 'tr', 'bi'] } : CARDIO;
  const s = new Szene(), haupt = hex(ton), halb = mix(GRAU, haupt, 0.5); const farbe = m => u.prim.includes(m) ? [...haupt, 0.28] : u.sek.includes(m) ? [...halb, 0.10] : GRAU;
  const { pose, geraet, blick } = posenVon(id, t), k = koerper(s, pose, farbe); geraet?.(s, k, haupt); return { s, blick };
}
// Bewegung: hin 1,3 s, kurz halten, zurück 2,3 s. Gibt Position 0 bis 1 und Abschnitt zurück
export function takt(ms, rund) {
  if (rund) return { t: (ms / 1600) % 1, teil: 0 };
  const x = (ms / 1000) % 4.4, w = a => a * a * (3 - 2 * a); return x < 1.3 ? { t: w(x / 1.3), teil: 0 } : x < 1.7 ? { t: 1, teil: 1 } : x < 4 ? { t: w(1 - (x - 1.7) / 2.3), teil: 2 } : { t: 0, teil: 3 };
}
// Standbild für Listen. Bewegungen, die unten beginnen, zeigen die tiefe Position.
const TIEF = /knie|presse$|hack|squat|belt|goblet|ausfall|bulg|step|kreuz|rdl|front$|pull$|swing|hip|glute/;
let werkstatt = null;
export function vorschaubild(id, u, ton, b, h) {
  if (!MUSTER[id] || !(b > 0)) return null; if (!werkstatt || werkstatt.z.gl.isContextLost()) { const c = document.createElement('canvas'), z = zeichner(c); if (!z) return null; werkstatt = { c, z }; }
  const { c, z } = werkstatt; c.width = b; c.height = h; const m = MUSTER[id], { s, blick } = bild(id, m.rund ? 0.12 : TIEF.test(id) && id !== 'kh-front' && id !== 'ma-dippresse' && id !== 'ka-ruderbreit' ? 0.12 : 0.62, u, ton);
  z.zeichne(s, { ...blick, ...rahmen(id, u, blick.gier, blick.nick, b / h, 0.1), ton: null }); return c.toDataURL('image/png');
}
export function abspielen(leinwand, id, u, ton, { beiTeil, beiEnde } = {}) {
  const z = zeichner(leinwand); if (!z) return null; let an = !matchMedia('(prefers-reduced-motion: reduce)').matches, uhr = 0, vor = 0, aus = false, dreh = 0, nick = 0, tempo = 1, teil = -1, zuletzt = 0, da = true, naechstes = 0, lang = 0, alt = '', rs = '', rb; const rund = MUSTER[id]?.rund;
  // Gleiches Bild (kurz halten) wird nicht noch einmal gezeichnet, der Rahmen nur beim Drehen neu gerechnet
  const male = () => { const q = takt(uhr, rund), v = Math.min(2, devicePixelRatio || 1), b = Math.round(leinwand.clientWidth * v), h = Math.round(leinwand.clientHeight * v), k = [q.t, dreh, nick, b, h].join(); if (!b) return; if (q.teil !== teil) { teil = q.teil; beiTeil?.(teil, rund); } if (k === alt) return; alt = k; const { s, blick } = bild(id, q.t, u, ton); if (leinwand.width !== b || leinwand.height !== h) { leinwand.width = b; leinwand.height = h; } const gi = blick.gier + dreh, ni = Math.max(-4, Math.min(75, (blick.nick ?? 12) + nick)), r = [gi, ni, b / h].join(); if (r !== rs) { rs = r; rb = rahmen(id, u, gi, ni, b / h); } z.zeichne(s, { gier: gi, nick: ni, ...rb, ton: mix([0.09, 0.10, 0.12], hex(ton), 0.22) }); };
  // Die Schleife läuft nur, solange die Figur spielt und zu sehen ist. 30 Bilder pro Sekunde, auch bei 120 Hz. Nach 45 Sekunden ohne Antippen bleibt sie stehen, das schont den Akku
  const lauf = n => { naechstes = 0; if (aus) return; if (!leinwand.isConnected) return stopp(); if (!an || !da) { vor = 0; return; } if (!document.hidden && n - zuletzt > 30) { const d = Math.min(60, n - (vor || n)); uhr += d * tempo; lang += d; vor = n; zuletzt = n; male(); if (lang > 25000) { an = false; lang = vor = 0; beiEnde?.(); return; } } naechstes = requestAnimationFrame(lauf); }, weiter = () => { if (!aus) naechstes ||= requestAnimationFrame(lauf); };
  const waechter = new IntersectionObserver(l => { da = l.at(-1).isIntersecting; weiter(); }); waechter.observe(leinwand);
  let fx = null; const start = e => { lang = 0; fx = [e.clientX, e.clientY, dreh, nick]; leinwand.setPointerCapture?.(e.pointerId); }, zieh = e => { if (!fx) return; dreh = fx[2] - (e.clientX - fx[0]) * 0.6; nick = fx[3] + (e.clientY - fx[1]) * 0.35; if (!an) male(); }, ende = () => { fx = null; };
  leinwand.addEventListener('pointerdown', start); leinwand.addEventListener('pointermove', zieh); leinwand.addEventListener('pointerup', ende); leinwand.addEventListener('pointercancel', ende);
  const stopp = () => { if (aus) return; aus = true; waechter.disconnect(); z.gl.getExtension('WEBGL_lose_context')?.loseContext(); }; male(); weiter();
  return { stopp, spielt: () => an, um() { an = !an; lang = 0; if (an) weiter(); else male(); return an; }, langsam() { lang = 0; tempo = tempo === 1 ? 0.45 : 1; return tempo !== 1; }, wenden() { const a = dreh, b = a + 180, t0 = performance.now(), f = n => { const t = Math.min(1, (n - t0) / 420); dreh = a + (b - a) * t * t * (3 - 2 * t); if (!aus) male(); if (t < 1 && !aus) requestAnimationFrame(f); }; requestAnimationFrame(f); } };
}
